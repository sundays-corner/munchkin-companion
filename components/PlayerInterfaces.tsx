import { createModel, useComputed, useSignal } from "@preact/signals";
import {
  TbGenderFemale,
  TbChevronLeft,
  TbChevronRight,
  TbDice5,
  TbGenderMale,
  TbMinus,
  TbPencil,
  TbPlus,
  TbTrash,
  TbUser,
} from "@preact-icons/tb";
import type { Card, Player, PlayerJoin } from "@/backend/Interfaces.ts";
import {
  AVATAR_COLOR_OPTIONS,
  AVATAR_OPTIONS,
  AVATAR_SEEDS,
  type AvatarOptionName,
  type AvatarParts,
  avatarUrl,
  CLASSES,
  MAX_CARD_MODIFIER,
  MAX_CARD_NAME_LENGTH,
  MAX_CARD_NOTE_LENGTH,
  MAX_CARDS,
  MAX_LEVEL,
  MAX_NAME_LENGTH,
  parseAvatar,
  playerPower,
  RAZZE,
} from "@/backend/constants.ts";
import { MessageType } from "@/backend/enum.ts";
import { CardList } from "@/components/GameSubComponents.tsx";
import { MutableRef, useEffect, useRef } from "preact/hooks";

const PART_LABELS: Record<AvatarOptionName, string> = {
  hair: "Capelli",
  hairColor: "Colore capelli",
  skinColor: "Pelle",
  eyes: "Occhi",
  mouth: "Bocca",
};

// Shows the single face of `current`. Each feature has left/right arrows that
// step through its options; skin and hair color use a color picker instead.
const DEFAULT_COLOR = { hairColor: "6a4e35", skinColor: "ecad80" };

export function AvatarPicker(
  { onSelect, current }: { onSelect: (a: string) => void; current: string },
) {
  const parsed = parseAvatar(current);
  const seed = parsed?.seed ?? AVATAR_SEEDS[0];
  const parts = parsed?.parts ?? {};
  const step = (name: keyof typeof AVATAR_OPTIONS, dir: 1 | -1) => {
    const list = AVATAR_OPTIONS[name];
    const i = list.indexOf(parts[name] ?? "");
    const next = i < 0
      ? (dir == 1 ? 0 : list.length - 1)
      : (i + dir + list.length) % list.length;
    onSelect(avatarUrl(seed, { ...parts, [name]: list[next] }));
  };
  const pick = <T,>(list: readonly T[]) =>
    list[Math.floor(Math.random() * list.length)];
  const randomize = () => {
    const random: AvatarParts = {};
    const names = Object.keys(AVATAR_OPTIONS) as (keyof typeof AVATAR_OPTIONS)[];
    for (const name of names) random[name] = pick(AVATAR_OPTIONS[name]);
    for (const name of AVATAR_COLOR_OPTIONS) {
      random[name] = Math.floor(Math.random() * 0x1000000).toString(16)
        .padStart(6, "0");
    }
    onSelect(avatarUrl(seed, random));
  };
  return (
    <div className="flex flex-col items-center gap-2 p-2">
      <div className="avatar">
        <div className="rounded-xl w-32">
          <img src={avatarUrl(seed, parts)} />
        </div>
      </div>
      <button type="button" className="btn btn-sm" onClick={randomize}>
        <TbDice5 /> Casuale
      </button>
      {(Object.keys(AVATAR_OPTIONS) as (keyof typeof AVATAR_OPTIONS)[]).map((
        name,
      ) => (
        <div className="flex items-center gap-2 text-xs" key={name}>
          <button
            type="button"
            className="btn btn-xs btn-circle"
            onClick={() => step(name, -1)}
          >
            <TbChevronLeft />
          </button>
          <span className="w-28 text-center">{PART_LABELS[name]}</span>
          <button
            type="button"
            className="btn btn-xs btn-circle"
            onClick={() => step(name, 1)}
          >
            <TbChevronRight />
          </button>
        </div>
      ))}
      {AVATAR_COLOR_OPTIONS.map((name) => (
        <label className="flex items-center gap-2 text-xs" key={name}>
          <span className="w-28 text-right">{PART_LABELS[name]}</span>
          <input
            type="color"
            value={"#" + (parts[name] ?? DEFAULT_COLOR[name])}
            onChange={(e) => {
              const v = (e.currentTarget as HTMLInputElement).value.slice(1)
                .toLowerCase();
              onSelect(avatarUrl(seed, { ...parts, [name]: v }));
            }}
          />
        </label>
      ))}
    </div>
  );
}

export const PlayerJoinModel = createModel((init: PlayerJoin) => {
  const playerJoin = useSignal<PlayerJoin>(init);
  const isValid = useComputed(() =>
    playerJoin.value.name != "" && playerJoin.value.imgurl != ""
  );

  return {
    playerJoin,
    isValid,
    edit(fields: Partial<PlayerJoin>) {
      playerJoin.value = { ...playerJoin.value, ...fields };
    },
  };
});
export type PlayerJoinModelInstance = InstanceType<typeof PlayerJoinModel>;

export function JoinPlayerForm(
  { player }: { player: PlayerJoinModelInstance },
) {
  return (
    <>
      <label className="input">
        <TbUser />
        <input
          type="text"
          required
          placeholder="Es. Barbara la Barbara"
          maxLength={MAX_NAME_LENGTH}
          onInput={(e) =>
            player.edit({ name: (e.currentTarget as HTMLInputElement).value })}
        />
        <label className="toggle text-base-content w-10 h-auto">
          <input
            type="checkbox"
            onInput={() =>
              player.edit({
                sex: player.playerJoin.value.sex == "M" ? "F" : "M",
              })}
          />
          <TbGenderMale aria-label="enabled" />
          <TbGenderFemale aria-label="disabled" />
        </label>
      </label>
      <AvatarPicker
        current={player.playerJoin.value.imgurl}
        onSelect={(imgurl) => player.edit({ imgurl })}
      />
    </>
  );
}

export const PlayerModel = createModel((init: Player) => {
  const player = useSignal(init);
  const preplayer = useSignal(init);
  // Reference comparison: every edit replaces the object, so this is true exactly
  // while there are unsaved changes.
  const ischanged = useComputed(() => player.value != preplayer.value);
  return {
    player,
    ischanged,
    edit(fields: Partial<Player>) {
      player.value = { ...player.value, ...fields };
    },
    cancelChanges() {
      player.value = preplayer.value;
    },
    async sendChanges(code: string) {
      // Snapshot first: edits made while the request is in flight must stay
      // marked as unsaved instead of being swallowed by this save.
      const sent = player.value;
      const res = await fetch("/api/updateplayer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, player: sent }),
      });
      if (!res.ok) return false;
      preplayer.value = sent; // mark what was sent as saved
      return true;
    },
  };
});
export type PlayerModelInstance = InstanceType<typeof PlayerModel>;

// Classes and races are both "pick any number from a fixed list", rendered as a
// row of daisyUI button-checkboxes.
function TagPicker(
  { options, selected, onChange, className }: {
    options: string[];
    selected: string[];
    onChange: (v: string[]) => void;
    className?: string;
  },
) {
  return (
    <div className={"text-center " + (className ?? "")}>
      {options.map((option: string) => (
        <input
          key={option}
          className="btn btn-xs mr-1"
          type="checkbox"
          aria-label={option}
          checked={selected.includes(option)}
          onChange={(e) => {
            const checked = (e.target as HTMLInputElement).checked;
            onChange(
              checked
                ? [...selected, option]
                : selected.filter((x: string) => x !== option),
            );
          }}
        />
      ))}
    </div>
  );
}

// Lets a player put cards on the table: each has a name, a +/- modifier and a
// short effect note. Changes go through the same autosave as the rest.
function CardsEditor(
  { cards, onChange }: { cards: Card[]; onChange: (c: Card[]) => void },
) {
  const name = useSignal("");
  const modifier = useSignal(0);
  const note = useSignal("");
  const canAdd = name.value.trim() !== "" && cards.length < MAX_CARDS;
  const add = () => {
    if (!canAdd) return;
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    onChange([...cards, {
      id,
      name: name.value.trim(),
      modifier: modifier.value,
      note: note.value.trim(),
    }]);
    name.value = "";
    modifier.value = 0;
    note.value = "";
  };
  return (
    <div className="flex flex-col items-center gap-2 w-full max-w-xs">
      <h3 className="font-semibold">Carte in tavola</h3>
      <CardList
        cards={cards}
        onRemove={(id) => onChange(cards.filter((c) => c.id !== id))}
      />
      <input
        type="text"
        className="input input-sm w-full"
        placeholder="Nome della carta"
        maxLength={MAX_CARD_NAME_LENGTH}
        value={name.value}
        onInput={(e) => {
          name.value = (e.currentTarget as HTMLInputElement).value;
        }}
      />
      <input
        type="text"
        className="input input-sm w-full"
        placeholder="Effetto (facoltativo)"
        maxLength={MAX_CARD_NOTE_LENGTH}
        value={note.value}
        onInput={(e) => {
          note.value = (e.currentTarget as HTMLInputElement).value;
        }}
      />
      <div className="join">
        <button
          type="button"
          className="btn btn-neutral btn-sm join-item"
          onClick={() => {
            modifier.value = Math.max(-MAX_CARD_MODIFIER, modifier.value - 1);
          }}
        >
          <TbMinus />
        </button>
        <span className="btn btn-sm join-item no-animation pointer-events-none">
          {modifier.value > 0 ? `+${modifier.value}` : modifier.value}
        </span>
        <button
          type="button"
          className="btn btn-neutral btn-sm join-item"
          onClick={() => {
            modifier.value = Math.min(MAX_CARD_MODIFIER, modifier.value + 1);
          }}
        >
          <TbPlus />
        </button>
      </div>
      <button
        type="button"
        className="btn btn-sm btn-neutral"
        disabled={!canAdd}
        onClick={add}
      >
        Metti in tavola
      </button>
    </div>
  );
}

// Builds the model inside its own component so that a `key` on this element
// remounts it and picks up a different player: PlayerModel's useSignal keeps the
// value it was first created with and ignores later init arguments.
export function PlayerEditorFor(
  { target, code, ws, canRemove, onRemoved }: {
    target: Player;
    code: string;
    ws: MutableRef<WebSocket | null>;
    canRemove?: boolean;
    onRemoved?: () => void;
  },
) {
  const model = new PlayerModel(target);
  return (
    <PlayerEditor
      playerM={model}
      code={code}
      ws={ws}
      canRemove={canRemove}
      onRemoved={onRemoved}
    />
  );
}

export function PlayerEditor(
  { playerM, code, ws, canRemove, onRemoved }: {
    playerM: PlayerModelInstance;
    code: string;
    ws: MutableRef<WebSocket | null>;
    canRemove?: boolean;
    onRemoved?: () => void;
  },
) {
  const saving = useSignal(false);
  const failed = useSignal(false);
  const failedFor = useRef<Player | null>(null);
  const editingIdentity = useSignal(false);
  const removing = useSignal(false);

  const save = async () => {
    saving.value = true;
    const sent = playerM.player.value;
    const ok = await playerM.sendChanges(code);
    // Only tell the other devices once the server actually accepted the change.
    if (ok) {
      ws.current?.send(
        JSON.stringify({
          type: MessageType.PLAYERCHANGE,
          player: playerM.player.value,
        }),
      );
    }
    failed.value = !ok;
    failedFor.current = ok ? null : sent; // do not retry the same state forever
    saving.value = false;
  };

  // Changes are saved by themselves shortly after the last edit. An empty name
  // is skipped because the server would reject it; it saves once a name is back.
  const current = playerM.player.value;
  useEffect(() => {
    if (!playerM.ischanged.value || saving.value) return;
    if (current.name.trim() === "" || failedFor.current === current) return;
    const timer = setTimeout(save, 600);
    return () => clearTimeout(timer);
  }, [current, saving.value]);

  const remove = async () => {
    const target = playerM.player.value;
    if (!confirm(`Rimuovere ${target.name} dalla partita?`)) return;
    removing.value = true;
    const res = await fetch("/api/removeplayer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, usersessionid: target.usersessionid }),
    });
    removing.value = false;
    if (!res.ok) return;
    ws.current?.send(
      JSON.stringify({
        type: MessageType.PLAYERREMOVED,
        usersessionid: target.usersessionid,
      }),
    );
    onRemoved?.();
  };

  return (
    <>
      <h1 className="text-2xl font-semibold text-center">
        {playerM.player.value.name}
      </h1>
      <div
        className="stats stats-horizontal shadow"
        style="overflow-x: visible;"
      >
        <div className="stat">
          <div className="stat-title">Totale Potenza</div>
          <div className="stat-value text-center">
            {playerPower(playerM.player.value)}
          </div>
        </div>
        <div className="stat text-secondary">
          <div className="avatar">
            <div className="w-24">
              <img src={playerM.player.value.avatar_url} />
            </div>
          </div>
        </div>
      </div>

      <button
        type="button"
        className="btn btn-ghost btn-xs"
        onClick={() => {
          editingIdentity.value = !editingIdentity.value;
        }}
      >
        <TbPencil /> {editingIdentity.value ? "Chiudi" : "Nome e aspetto"}
      </button>
      {editingIdentity.value && (
        <div className="flex flex-col items-center gap-2 w-full max-w-xs">
          <label className="input w-full">
            <TbUser />
            <input
              type="text"
              value={playerM.player.value.name}
              placeholder="Es. Barbara la Barbara"
              maxLength={MAX_NAME_LENGTH}
              onInput={(e) =>
                playerM.edit({
                  name: (e.currentTarget as HTMLInputElement).value,
                })}
            />
          </label>
          <AvatarPicker
            current={playerM.player.value.avatar_url}
            onSelect={(avatar_url) => playerM.edit({ avatar_url })}
          />
        </div>
      )}

      <div className="text-center">
        <p>Livello:</p>
        <p className="text-3xl font-extrabold">
          {playerM.player.value.level}
        </p>
        <div className="join pt-3 flex justify-center">
          <button
            type="button"
            className="btn btn-neutral btn-sm join-item"
            aria-label="Meno livello"
            disabled={playerM.player.value.level <= 1}
            onClick={() =>
              playerM.edit({ level: playerM.player.value.level - 1 })}
          >
            <TbMinus />
          </button>
          <button
            type="button"
            className="btn btn-neutral btn-sm join-item"
            aria-label="Più livello"
            disabled={playerM.player.value.level >= MAX_LEVEL}
            onClick={() =>
              playerM.edit({ level: playerM.player.value.level + 1 })}
          >
            <TbPlus />
          </button>
        </div>
      </div>

      <div className="grid grid-flow-col grid-cols-2 gap-4">
        <div className="row-span-4">
          <p className="text-center">Sesso:</p>
          <label className="swap swap-flip text-5xl w-full">
            <input
              type="checkbox"
              checked={playerM.player.value.sex === "M"}
              onInput={(e) =>
                playerM.edit({
                  sex: (e.currentTarget as HTMLInputElement).checked
                    ? "M"
                    : "F",
                })}
            />
            <div className="swap-on">
              <TbGenderMale />
            </div>
            <div className="swap-off">
              <TbGenderFemale />
            </div>
          </label>
        </div>
        <div className="row-span-4">
          <p className="text-center">Equip:</p>
          <p className="text-3xl font-extrabold text-center">
            {playerM.player.value.equipaggiamento}
          </p>
          <div className="join pt-3 flex justify-center">
            <button
              type="button"
              className="btn btn-neutral btn-sm join-item"
              onClick={() =>
                playerM.edit({
                  equipaggiamento: Math.max(
                    0,
                    playerM.player.value.equipaggiamento - 1,
                  ),
                })}
            >
              <TbMinus />
            </button>
            <button
              type="button"
              className="btn btn-neutral btn-sm join-item"
              onClick={() => playerM.edit({
                equipaggiamento: playerM.player.value.equipaggiamento + 1,
              })}
            >
              <TbPlus />
            </button>
          </div>
        </div>
      </div>

      <div className="text-center">
        <p>Oro:</p>
        <p className="text-3xl font-extrabold">
          {playerM.player.value.oro ?? 0}
        </p>
        <div className="join pt-3 flex justify-center">
          <button
            type="button"
            className="btn btn-neutral btn-sm join-item"
            aria-label="Meno oro"
            onClick={() =>
              playerM.edit({
                oro: Math.max(0, (playerM.player.value.oro ?? 0) - 1),
              })}
          >
            <TbMinus />
          </button>
          <button
            type="button"
            className="btn btn-neutral btn-sm join-item"
            aria-label="Più oro"
            onClick={() =>
              playerM.edit({ oro: (playerM.player.value.oro ?? 0) + 1 })}
          >
            <TbPlus />
          </button>
        </div>
      </div>

      <TagPicker
        className="mt-6"
        options={CLASSES}
        selected={playerM.player.value.classes}
        onChange={(classes) => playerM.edit({ classes })}
      />
      <TagPicker
        options={RAZZE}
        selected={playerM.player.value.races}
        onChange={(races) => playerM.edit({ races })}
      />

      <CardsEditor
        cards={playerM.player.value.cards ?? []}
        onChange={(cards) => playerM.edit({ cards })}
      />

      <div className="grow"></div>
      <p className="text-sm opacity-70 mb-2" role="status">
        {failed.value
          ? "Salvataggio non riuscito, riprovo alla prossima modifica"
          : saving.value || playerM.ischanged.value
          ? "Salvataggio..."
          : "Salvato"}
      </p>
      {canRemove && (
        <button
          type="button"
          className="btn btn-error btn-sm mb-2"
          onClick={remove}
          disabled={removing.value}
        >
          <TbTrash /> {removing.value ? "Rimozione..." : "Rimuovi giocatore"}
        </button>
      )}
    </>
  );
}
