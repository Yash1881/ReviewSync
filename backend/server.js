require('dotenv').config()
const { createClient } = require('@supabase/supabase-js')
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY)
const express = require('express')
const cors = require('cors')
const axios = require('axios')
const http = require('http')
const { Server } = require('socket.io')

const app = express()
// This tells the app: Use Railway's port if available, otherwise use 3001
const PORT = process.env.PORT || 3001;
const server = http.createServer(app)
const io = new Server(server, {
  cors: { 
    origin: process.env.FRONTEND_URL || "http://localhost:5173", 
    methods: ["GET", "POST"] 
  }
});

const CLIENT_ID = process.env.GITHUB_CLIENT_ID
const CLIENT_SECRET = process.env.GITHUB_CLIENT_SECRET

app.use(cors())
app.use(express.json())

// HELPER: Fixes the 'owner/repo/pull/number' format for the database
const cleanId = (id) => {
  if (!id) return ''
  if (id.includes('github.com')) {
    const parts = new URL(id).pathname.split('/')
    return `${parts[1]}/${parts[2]}/${parts[4]}`
  }
  return id.replace('/pull/', '/')
}

app.get('/api/pr', async (req, res) => {
  const { owner, repo, pull_number } = req.query
  const authHeader = req.headers.authorization
  const userToken = authHeader && authHeader.split(' ')[1]
  const tokenToUse = (userToken && userToken !== 'null' && userToken !== 'undefined') ? userToken : process.env.GITHUB_TOKEN

  const prUrl = `https://api.github.com/repos/${owner}/${repo}/pulls/${pull_number}`
  const headers = tokenToUse ? { Authorization: `Bearer ${tokenToUse}` } : {}

  try {
    const [response, filesRes] = await Promise.all([
      fetch(prUrl, { headers }),
      fetch(`${prUrl}/files?per_page=100`, { headers })
    ])
    const failed = [response, filesRes].find(r => !r.ok)
    if (failed) {
      const messages = {
        401: 'Your GitHub sign-in has expired. Sign in again.',
        403: 'GitHub refused the request. You may have hit its rate limit, so try again in a few minutes.',
        404: 'GitHub could not find it. Check the link, or sign in if the repository is private.'
      }
      return res.status(failed.status).json({ error: messages[failed.status] || `GitHub returned an error (${failed.status}).` })
    }
    const [data, filesData] = await Promise.all([response.json(), filesRes.json()])
    res.json({
      title: data.title,
      author: data?.user?.login || 'unknown',
      state: data?.state || 'closed',
      additions: data?.additions || 0,
      deletions: data?.deletions || 0,
      changed_files: data.changed_files,
      files: filesData.map(f => ({ 
        filename: f.filename, 
        patch: f.patch, 
        additions: f.additions, 
        deletions: f.deletions 
      }))
    });
  } catch (err) { res.status(500).json({ error: err.message }) }
})

// --- FIX: HISTORY ROUTE ---
app.get('/api/history', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('comments')
      .select('pr_id, created_at')
      .order('created_at', { ascending: false });

    if (error) throw error;

    // We make sure the IDs are clean before sending to frontend
    // Rows are newest first, so keep the first one seen for each PR
    const latest = new Map();
    for (const item of data) {
      const id = cleanId(item.pr_id);
      if (!latest.has(id)) latest.set(id, { ...item, pr_id: id });
    }
    const uniquePrs = [...latest.values()];
    res.json(uniquePrs);
  } catch (err) { res.status(500).json([]) }
})

app.post('/api/explain', async (req, res) => {
  const { patch, filename } = req.body
  try {
    const { data: cached } = await supabase.from('ai_cache').select('explanation').eq('patch_hash', patch).maybeSingle()
    if (cached) return res.json({ explanation: cached.explanation })
    const Groq = require('groq-sdk')
    const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })
    const completion = await groq.chat.completions.create({
      model: 'openai/gpt-oss-120b',
      messages: [{ role: 'system', content: 'Senior dev.' }, { role: 'user', content: patch }]
    })
    const aiText = completion.choices[0].message.content
    await supabase.from('ai_cache').insert({ patch_hash: patch, explanation: aiText })
    res.json({ explanation: aiText })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

app.get('/api/auth/github', (req, res) => {
  res.redirect(`https://github.com/login/oauth/authorize?client_id=${CLIENT_ID}&scope=repo`);
})

app.get('/api/auth/callback', async (req, res) => {
  const code = req.query.code
  try {
    // This tells the backend to send the user to Vercel instead of localhost
// 1. Trade the 'code' for a real 'access_token'
    const tokenRes = await axios.post('https://github.com/login/oauth/access_token', {
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
      code: code
    }, {
      headers: { Accept: 'application/json' }
    });

    const accessToken = tokenRes.data.access_token;

    // 2. Send the user to Vercel (FRONTEND_URL) with the token
    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
    res.redirect(`${frontendUrl}?token=${accessToken}`);
  } catch (e) { res.status(500).send("Auth failed") }
})

const sendViewerCount = (prId, leaving = 0) => {
  const clients = io.sockets.adapter.rooms.get(prId)
  io.to(prId).emit('update-viewer-count', Math.max(0, (clients ? clients.size : 0) - leaving))
}

io.on('connection', (socket) => {
  socket.on('join-pr', async (rawPrId) => {
    const prId = cleanId(rawPrId)
    socket.join(prId)
    sendViewerCount(prId)
    const { data } = await supabase.from('comments').select('*').eq('pr_id', prId).order('created_at', { ascending: true })
    if (data) socket.emit('load-comments', data)
  })

  socket.on('leave-pr', (rawPrId) => {
    const prId = cleanId(rawPrId)
    socket.leave(prId)
    sendViewerCount(prId)
  })

  // 'disconnecting' fires while the socket is still counted in its rooms
  socket.on('disconnecting', () => {
    for (const room of socket.rooms) if (room !== socket.id) sendViewerCount(room, 1)
  })

  socket.on('share-explanation', (data) => {
    const prId = cleanId(data.prId)
    if (!socket.rooms.has(prId)) return
    socket.to(prId).emit('receive-shared-explanation', { filename: data.filename, explanation: data.explanation })
  })

  socket.on('send-comment', async (data) => {
    const prId = cleanId(data.prId)
    try {
      const { data: savedRow, error } = await supabase.from('comments').insert({
        pr_id: prId, filename: data.filename, line_index: data.line_index, text: data.text, author: data.author
      }).select().single()
      if (!error) io.to(prId).emit('receive-comment', savedRow)
    } catch (e) { console.log(e.message) }
  })

  socket.on('delete-comment', async (data) => {
    const prId = cleanId(data.prId)
    await supabase.from('comments').delete().eq('id', data.commentId)
    io.to(prId).emit('comment-removed', data.commentId)
  })
})

server.listen(PORT, () => console.log(`Server live on ${PORT}`))