export default function Loader({ text = "Cargando..." }) {
  return (
    <div className="loader">
      <span className="spinner" />
      <span className="muted">{text}</span>
    </div>
  );
}
