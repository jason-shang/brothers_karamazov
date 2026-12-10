import { ACTS, type SceneId } from "@/lib/storyData";

interface PlaybillProps {
  sceneId: SceneId;
  onSelectAct: (sceneId: SceneId) => void;
  compact?: boolean;
}

export default function Playbill({ sceneId, onSelectAct, compact = false }: PlaybillProps) {
  return (
    <nav
      aria-label="Theatre acts"
      className={`playbill ${compact ? "playbill--compact" : ""}`}
    >
      <div className="playbill__inner">
        {ACTS.map((act, index) => {
          const isActive = act.id === sceneId;
          return (
            <div key={act.id} className="playbill__item">
              {index > 0 && <span aria-hidden="true" className="playbill__ornament">❧</span>}
              <button
                type="button"
                aria-current={isActive ? "page" : undefined}
                onClick={() => onSelectAct(act.id)}
                className={`playbill__act ${isActive ? "playbill__act--active" : ""}`}
              >
                {isActive && <span aria-hidden="true" className="wax-dot" />}
                <span className="playbill__label-full">{act.shortLabel}</span>
                <span className="playbill__label-short">{act.numeral}</span>
              </button>
            </div>
          );
        })}
      </div>
    </nav>
  );
}
