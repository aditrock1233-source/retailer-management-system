export default function Modal({ title, onClose, children }) {
  return (
    <div className="ov" onClick={onClose}>
      <div className="md" onClick={(e) => e.stopPropagation()}>
        <h1>{title}</h1>
        {children}
      </div>
    </div>
  )
}
