import { changeSettings, COUNTS, MAX_MINIMUM, type Settings } from "@/lib/settings";
import styles from "./MatchSettings.module.css";

type Props = { settings: Settings; onCount: (count: number) => void };

export function MatchSettings({ settings, onCount }: Props) {
  return (
    <div className={styles.settings}>
      <label htmlFor="minimum">Minimum match</label>
      <input
        id="minimum"
        type="range"
        min={0}
        max={MAX_MINIMUM}
        step={5}
        value={settings.minimum}
        aria-valuetext={`${settings.minimum}%`}
        onChange={(e) => changeSettings({ minimum: Number(e.target.value) })}
      />
      <output htmlFor="minimum">{settings.minimum}%</output>
      <label htmlFor="count">Show the best</label>
      <select id="count" value={settings.count} onChange={(e) => onCount(Number(e.target.value))}>
        {COUNTS.map((n) => (
          <option key={n} value={n}>
            {n} shots
          </option>
        ))}
      </select>
    </div>
  );
}
