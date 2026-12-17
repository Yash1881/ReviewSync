import Bar from './Bar'

function PRSkeleton() {
  return (
    <div className="review skeleton" role="status">
      <span className="sr-only">Loading pull request</span>
      <aside className="sidebar">
        <div className="summary">
          <Bar width="92%" height={16} />
          <Bar width="60%" />
          <Bar width="75%" />
          <Bar width="45%" />
        </div>
        <div className="summary" style={{ border: 0 }}>
          {['80%', '62%', '90%', '70%', '55%'].map(w => <Bar key={w} width={w} />)}
        </div>
      </aside>
      <section className="diffs" style={{ overflow: 'hidden' }}>
        {[0, 1, 2].map(i => (
          <div className="file" key={i}>
            <div className="file-head"><Bar width="38%" /></div>
            <div style={{ padding: 16 }}>
              {['70%', '48%', '84%', '60%', '76%', '35%'].map(w => <Bar key={w} width={w} />)}
            </div>
          </div>
        ))}
      </section>
    </div>
  )
}

export default PRSkeleton
