import { useState } from 'react';
import { Player } from '../../types/game';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { AvatarPicker } from './AvatarPicker';
import { useGameStore } from '../../store/gameStore';
import { getSocket } from '../../services/socket';
import { useAuthStore } from '../../store/authStore';

const CLASSES = ['Guerriero', 'Mago', 'Ladro', 'Chierico', 'Bardo', 'Ranger', 'Druido', 'Paladino', 'Nessuna'];
const RACES = ['Umano', 'Elfo', 'Nano', 'Halfling', 'Orco', 'Gnomo', 'Nessuna'];

interface Props { open: boolean; onClose: () => void; player: Player; gameId: string; canKick?: boolean; }

export function PlayerEditor({ open, onClose, player, gameId, canKick }: Props) {
  const [form, setForm] = useState({ ...player });
  const [saving, setSaving] = useState(false);
  const [confirmKick, setConfirmKick] = useState(false);
  const { initData } = useAuthStore();

  function set(key: keyof Player, value: any) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function kickPlayer() {
    const socket = getSocket(initData);
    socket.emit('kick_player', { gameId, playerId: player.id });
    setConfirmKick(false);
    onClose();
  }

  async function save() {
    setSaving(true);
    try {
      const socket = getSocket(initData);
      socket.emit('update_player', {
        gameId,
        playerId: player.id,
        name: form.name,
        avatar_url: form.avatar_url,
        gender: form.gender,
        level: form.level,
        class_name: form.class_name,
        race: form.race,
        equipment_bonus: form.equipment_bonus,
        temp_bonus: form.temp_bonus,
        special_modifiers: form.special_modifiers,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  }

  const previewPower = form.level + form.equipment_bonus + form.temp_bonus + form.special_modifiers;

  return (
    <Modal open={open} onClose={onClose} title="Il Tuo Personaggio">
      <div className="space-y-4">
        <div>
          <label className="block font-body text-sm text-brown/70 mb-1">Nome</label>
          <input
            value={form.name}
            onChange={(e) => set('name', e.target.value)}
            className="w-full px-4 py-2 rounded-lg border-2 border-gold/40 bg-parchment-dark font-body text-brown focus:outline-none focus:border-gold"
          />
        </div>

        <AvatarPicker
          value={form.avatar_url || ''}
          onChange={(url) => set('avatar_url', url)}
        />

        <div>
          <label className="block font-body text-sm text-brown/70 mb-2">Sesso</label>
          <div className="flex gap-3">
            {(['M', 'F'] as const).map((g) => (
              <button
                key={g}
                onClick={() => set('gender', g)}
                className={`flex-1 py-2 rounded-lg border-2 font-body font-semibold transition-all ${
                  form.gender === g ? 'bg-gold border-gold-dark text-brown' : 'bg-parchment-dark border-gold/30 text-brown/60'
                }`}
              >
                {g === 'M' ? '♂ Maschio' : '♀ Femmina'}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block font-body text-sm text-brown/70 mb-1">Livello: <span className="font-bold text-brown">{form.level}</span></label>
          <input
            type="range" min={1} max={10} value={form.level}
            onChange={(e) => set('level', Number(e.target.value))}
            className="w-full accent-gold"
          />
          <div className="flex justify-between text-xs text-brown/40 font-body mt-1">
            {Array.from({ length: 10 }, (_, i) => <span key={i}>{i + 1}</span>)}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block font-body text-sm text-brown/70 mb-1">Classe</label>
            <select
              value={form.class_name || ''}
              onChange={(e) => set('class_name', e.target.value || null)}
              className="w-full px-3 py-2 rounded-lg border-2 border-gold/40 bg-parchment-dark font-body text-brown focus:outline-none focus:border-gold text-sm"
            >
              {CLASSES.map((c) => <option key={c} value={c === 'Nessuna' ? '' : c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-body text-sm text-brown/70 mb-1">Razza</label>
            <select
              value={form.race || ''}
              onChange={(e) => set('race', e.target.value || null)}
              className="w-full px-3 py-2 rounded-lg border-2 border-gold/40 bg-parchment-dark font-body text-brown focus:outline-none focus:border-gold text-sm"
            >
              {RACES.map((r) => <option key={r} value={r === 'Nessuna' ? '' : r}>{r}</option>)}
            </select>
          </div>
        </div>

        <div className="space-y-3">
          {[
            { key: 'equipment_bonus', label: 'Bonus Equipaggiamento' },
            { key: 'temp_bonus', label: 'Bonus Temporanei' },
            { key: 'special_modifiers', label: 'Modificatori Speciali' },
          ].map(({ key, label }) => (
            <div key={key}>
              <label className="block font-body text-sm text-brown/70 mb-1">
                {label}: <span className="font-bold text-brown">{(form as any)[key]}</span>
              </label>
              <div className="flex items-center gap-2">
                <button onClick={() => set(key as any, (form as any)[key] - 1)}
                  className="w-9 h-9 rounded-lg bg-crimson text-parchment font-bold text-lg hover:bg-crimson-light transition-colors">−</button>
                <input
                  type="number"
                  value={(form as any)[key]}
                  onChange={(e) => set(key as any, parseInt(e.target.value) || 0)}
                  className="flex-1 px-3 py-2 rounded-lg border-2 border-gold/40 bg-parchment-dark font-body text-brown text-center focus:outline-none focus:border-gold"
                />
                <button onClick={() => set(key as any, (form as any)[key] + 1)}
                  className="w-9 h-9 rounded-lg bg-gold text-brown font-bold text-lg hover:bg-gold-light transition-colors">+</button>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-brown rounded-xl p-4 text-center">
          <p className="font-body text-parchment/70 text-sm">Potere Totale</p>
          <p className="font-display text-4xl font-black text-gold">{previewPower}</p>
          <p className="font-body text-parchment/50 text-xs mt-1">
            {form.level} + {form.equipment_bonus} + {form.temp_bonus} + {form.special_modifiers}
          </p>
        </div>

        {canKick && !confirmKick && (
          <button
            onClick={() => setConfirmKick(true)}
            className="w-full py-2.5 rounded-xl border-2 border-crimson/40 text-crimson font-body font-semibold text-sm hover:bg-crimson/10 transition-colors"
          >
            🚫 Rimuovi dalla partita
          </button>
        )}

        {confirmKick && (
          <div className="bg-crimson/10 border-2 border-crimson rounded-xl p-4 space-y-3">
            <p className="font-body text-sm text-brown text-center">
              Rimuovere <strong>{player.name}</strong> dalla partita?
            </p>
            <div className="flex gap-2">
              <button onClick={() => setConfirmKick(false)} className="flex-1 py-2 rounded-lg border-2 border-gold/40 font-body font-semibold text-brown text-sm hover:border-gold transition-colors">Annulla</button>
              <button onClick={kickPlayer} className="flex-1 py-2 rounded-lg bg-crimson border-2 border-crimson-dark font-body font-semibold text-parchment text-sm hover:bg-crimson-light transition-colors">Rimuovi</button>
            </div>
          </div>
        )}

        <div className="flex gap-3 pt-2">
          <Button variant="ghost" onClick={onClose} className="flex-1">Annulla</Button>
          <Button onClick={save} disabled={saving} className="flex-1">{saving ? 'Salvo...' : '✓ Salva'}</Button>
        </div>
      </div>
    </Modal>
  );
}
