import "./tile.css";

export default function Tile({ title, value, hint }) {
  return (
    <div className="tile" role="group" aria-label={title}>
      <div className="tileHeader">
        <div className="tileTitle">{title}</div>
        {hint ? <div className="tileHint">{hint}</div> : null}
      </div>
      <div className="tileValue" data-testid="tile-value">
        {value}
      </div>
    </div>
  );
}