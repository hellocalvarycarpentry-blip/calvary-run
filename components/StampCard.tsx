export default function StampCard({ stamps = 0 }: { stamps: number }) {
  return (
    <div className="grid" style={{gridTemplateColumns:'repeat(5, minmax(0,1fr))'}}>
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="card" style={{textAlign:'center', fontSize:24}}>
          {i < stamps ? '★' : '☆'}
        </div>
      ))}
    </div>
  );
}
