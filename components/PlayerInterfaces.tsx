import { createModel, useComputed, useSignal } from "@preact/signals";
import {
  TbGenderFemale,
  TbGenderMale,
  TbMinus,
  TbPencil,
  TbPlus,
  TbTrash,
  TbUser,
} from "@preact-icons/tb";
import type { Player, PlayerJoin, TableCard } from "@/backend/Interfaces.ts";
import {
  AVATAR_SEEDS,
  avatarUrl,
  CLASSES,
  MAX_CARD_BONUS,
  MAX_CARD_EFFECT_LENGTH,
  MAX_CARD_NAME_LENGTH,
  MAX_CARDS,
  MAX_LEVEL,
  MAX_NAME_LENGTH,
  maxClasses,
  maxRaces,
  playerPower,
  RAZZE,
} from "@/backend/constants.ts";
import { MessageType } from "@/backend/enum.ts";
import { CardList } from "@/components/GameSubComponents.tsx";
import { MutableRef } from "preact/hooks";

// Which avatar is highlighted comes straight from `current`, so the picker always
// reflects the player it is editing rather than a second copy of that state.
export function AvatarPicker(
  { onSelect, current }: { onSelect: (a: string) => void; current: string },
) {
  return (
    <div class="grid grid-cols-4 gap-3 p-2">
      {AVATAR_SEEDS.map((seed) => {
        const url = avatarUrl(seed);
        return (
          <div className="avatar" key={seed} onClick={() => onSelect(url)}>
            <div
              className={url === current
                ? "ring-base-300 rounded-xl ring-3 w-20"
                : "w-20"}
            >
              <img src={url} />
            </div>
          </div>
        );
      })}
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
      const res = await fetch("/api/updateplayer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, player: player.value }),
      });
      if (!res.ok) return false;
      preplayer.value = player.value; // mark current state as saved
      return true;
    },
  };
});
const LEVELS = Array.from({ length: MAX_LEVEL }, (_, i) => i + 1);
export type PlayerModelInstance = InstanceType<typeof PlayerModel>;

// Classes and races are both "pick up to `max` from a fixed list", rendered as a
// row of daisyUI button-checkboxes. At the limit the unpicked ones are disabled.
function TagPicker(
  { options, selected, onChange, max, className }: {
    options: string[];
    selected: string[];
    onChange: (v: string[]) => void;
    max: number;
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
          disabled={!selected.includes(option) && selected.length >= max}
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

// The player's cards on the table: the list, with a remove button on each, and
// a small form to add one. Saved with the rest of the sheet.
function CardsEditor(
  { cards, onChange }: {
    cards: TableCard[];
    onChange: (cards: TableCard[]) => void;
  },
) {
  const name = useSignal("");
  const bonus = useSignal(0);
  const effect = useSignal("");
  const canAdd = name.value.trim() !== "" && cards.length < MAX_CARDS;

  const add = () => {
    if (!canAdd) return;
    onChange([...cards, {
      name: name.value.trim(),
      bonus: bonus.value,
      effect: effect.value.trim(),
    }]);
    name.value = "";
    bonus.value = 0;
    effect.value = "";
  };

  return (
    <div className="flex flex-col items-center gap-2 w-full max-w-xs mt-4">
      <p className="font-semibold">Carte in gioco</p>
      <CardList
        cards={cards}
        onRemove={(i) => onChange(cards.filter((_, j) => j !== i))}
      />
      <input
        type="text"
        className="input input-sm w-full"
        placeholder="Nome carta, es. Elmo del Coraggio"
        maxLength={MAX_CARD_NAME_LENGTH}
        value={name.value}
        onInput={(e) => {
          name.value = (e.currentTarget as HTMLInputElement).value;
        }}
      />
      <div className="flex items-center gap-2 w-full">
        <span className="text-sm">Bonus/malus</span>
        <div className="join">
          <button
            type="button"
            className="btn btn-neutral btn-xs join-item"
            aria-label="Meno"
            onClick={() => {
              bonus.value = Math.max(-MAX_CARD_BONUS, bonus.value - 1);
            }}
          >
            <TbMinus />
          </button>
          <span className="btn btn-xs join-item no-animation pointer-events-none">
            {bonus.value > 0 ? `+${bonus.value}` : bonus.value}
          </span>
          <button
            type="button"
            className="btn btn-neutral btn-xs join-item"
            aria-label="Più"
            onClick={() => {
              bonus.value = Math.min(MAX_CARD_BONUS, bonus.value + 1);
            }}
          >
            <TbPlus />
          </button>
        </div>
      </div>
      <textarea
        className="textarea textarea-sm w-full"
        placeholder="Effetto (facoltativo)"
        maxLength={MAX_CARD_EFFECT_LENGTH}
        rows={2}
        value={effect.value}
        onInput={(e) => {
          effect.value = (e.currentTarget as HTMLTextAreaElement).value;
        }}
      />
      <button
        type="button"
        className="btn btn-sm"
        onClick={add}
        disabled={!canAdd}
      >
        <TbPlus /> Aggiungi carta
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
  const superMunchkin = playerM.player.value.super_munchkin ?? false;
  const mezzosangue = playerM.player.value.mezzosangue ?? false;
  const saving = useSignal(false);
  const editingIdentity = useSignal(false);
  const removing = useSignal(false);

  const save = async () => {
    saving.value = true;
    const ok = await playerM.sendChanges(code);
    // Only tell the other devices once the server actually accepted the change.
    if (ok) {
      ws.current?.send(
        JSON.stringify({
          type: MessageType.PLAYERCHANGE,
          player: playerM.player.value,
        }),
      );
      editingIdentity.value = false;
    }
    saving.value = false;
  };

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

      Livello:
      <div className="w-full max-w-xs">
        <input
          type="range"
          min={1}
          max={LEVELS.length}
          step="1"
          value={playerM.player.value.level}
          className="range range-sm"
          onInput={(e) =>
            playerM.edit({
              level: parseInt((e.currentTarget as HTMLInputElement).value, 10),
            })}
        />
        <div className="flex justify-between px-2.5 mt-2 text-xs">
          {LEVELS.map((n: number) => <span key={n}>|</span>)}
        </div>
        <div className="flex justify-between px-2.5 mt-2 text-xs">
          {LEVELS.map((n: number) => (
            <span key={n}>{String(n).padStart(2, "0")}</span>
          ))}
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

      <TagPicker
        className="mt-6"
        options={CLASSES}
        selected={playerM.player.value.classes}
        max={maxClasses(superMunchkin)}
        onChange={(classes) => playerM.edit({ classes })}
      />
      <TagPicker
        options={RAZZE}
        selected={playerM.player.value.races}
        max={maxRaces(mezzosangue)}
        onChange={(races) => playerM.edit({ races })}
      />
      <div className="flex justify-center gap-6 mt-2">
        <label className="label text-sm">
          <input
            type="checkbox"
            className="toggle toggle-sm"
            checked={superMunchkin}
            onChange={(e) => {
              const on = (e.target as HTMLInputElement).checked;
              // Losing the card drops the second class.
              playerM.edit({
                super_munchkin: on,
                classes: playerM.player.value.classes.slice(0, maxClasses(on)),
              });
            }}
          />
          Super Munchkin
        </label>
        <label className="label text-sm">
          <input
            type="checkbox"
            className="toggle toggle-sm"
            checked={mezzosangue}
            onChange={(e) => {
              const on = (e.target as HTMLInputElement).checked;
              playerM.edit({
                mezzosangue: on,
                races: playerM.player.value.races.slice(0, maxRaces(on)),
              });
            }}
          />
          Mezzosangue
        </label>
      </div>

      <CardsEditor
        cards={playerM.player.value.cards ?? []}
        onChange={(cards) => playerM.edit({ cards })}
      />

      <div className="grow"></div>
      <div className="space-x-4 mb-2">
        <button
          type="button"
          className="btn join-item"
          onClick={() => playerM.cancelChanges()}
          disabled={!playerM.ischanged.value || saving.value}
        >
          Cancella
        </button>
        <button
          type="button"
          className="btn btn-neutral join-item"
          onClick={save}
          disabled={!playerM.ischanged.value || saving.value}
        >
          {saving.value ? "Salvataggio..." : "Salva"}
        </button>
      </div>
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
