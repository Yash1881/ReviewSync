const paths = {
  chevron: 'M6 3.5 10.5 8 6 12.5',
  arrow: 'M3 8h10M9 4l4 4-4 4',
  plus: 'M8 3.5v9M3.5 8h9',
  comment: 'M2.5 3.5h11v7.5H7l-3 2.5V11H2.5z',
  spark: 'M8 2l1.5 4.5L14 8l-4.5 1.5L8 14l-1.5-4.5L2 8l4.5-1.5z',
}

export default function Icon({ name, size = 16 }: { name: keyof typeof paths; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  )
}
