const Bar = ({ width = '100%', height }: { width?: string; height?: number }) => (
  <div className="bar" style={{ width, height }} />
)

export default Bar
