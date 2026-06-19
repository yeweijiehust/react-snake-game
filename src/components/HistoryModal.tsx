import { useState, useEffect, useRef } from 'react';
import { getHistory, type GameRecord } from '../game/storage';
import { useLocale } from '../hooks/useLocale';

interface Props {
  onClose: () => void;
}

export function HistoryModal({ onClose }: Props) {
  const { t, locale } = useLocale();
  const [records, setRecords] = useState<GameRecord[]>([]);
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setRecords(getHistory());
    btnRef.current?.focus();
  }, []);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    if (locale === 'zh') {
      const y = d.getFullYear();
      const mon = d.getMonth() + 1;
      const day = d.getDate();
      const h = String(d.getHours()).padStart(2, '0');
      const min = String(d.getMinutes()).padStart(2, '0');
      return `${y}/${mon}/${day} ${h}:${min}`;
    }
    const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    const mon = months[d.getMonth()];
    const day = d.getDate();
    const h = d.getHours();
    const min = String(d.getMinutes()).padStart(2, '0');
    const ampm = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 || 12;
    return `${mon} ${day}, ${h12}:${min} ${ampm}`;
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{t('gameHistory')}</h2>
          <button className="modal-close" onClick={onClose} ref={btnRef}>
            &times;
          </button>
        </div>
        {records.length === 0 ? (
          <p className="empty-state">{t('noGamesYet')}</p>
        ) : (
          <table className="records-table">
            <thead>
              <tr>
                <th>{t('tableNum')}</th>
                <th>{t('tableScore')}</th>
                <th>{t('tableDate')}</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r, i) => (
                <tr key={i}>
                  <td>{i + 1}</td>
                  <td>{r.score}</td>
                  <td>{formatDate(r.date)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
