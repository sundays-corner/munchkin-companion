// The QR code is an SVG this file generates itself from the game code, so the
// single dangerouslySetInnerHTML below never receives user-supplied markup.
// deno-lint-ignore-file react-no-danger
import { Signal, useSignal } from "@preact/signals";
import type { ComponentChildren } from "preact";
import {
  TbDice1,
  TbDice2,
  TbDice3,
  TbDice4,
  TbDice5,
  TbDice6,
  TbMinus,
  TbPlus,
  TbTools,
  TbTrash,
} from "@preact-icons/tb";
import type { Card, Player } from "@/backend/Interfaces.ts";
import { cardsModifier, playerPower } from "@/backend/constants.ts";
import { MessageType } from "@/backend/enum.ts";
import { qrcode } from "@libs/qrcode";
import { MutableRef } from "preact/hooks";

// `onSelect` turns the rows into buttons; the host uses it to pick whose sheet to edit.
export function Classifica(
  props: { players: Player[]; onSelect?: (p: Player) => void; title?: string },
) {
  const ranked = [...props.players].sort((a, b) =>
    b.level - a.level || playerPower(b) - playerPower(a)
  );
  return (
    <div className="flex flex-col gap-2 w-full max-w-md">
      <h2 className="text-2xl font-semibold text-center">
        {props.title ?? `Giocatori (${ranked.length})`}
      </h2>
      {ranked.length === 0 && (
        <p className="text-center opacity-60">Nessun giocatore connesso</p>
      )}
      {ranked.map((player) => {
        const row = (
          <>
            <div className="avatar">
              <div className="w-10 rounded-full">
                <img src={player.avatar_url} />
              </div>
            </div>
            <span className="font-semibold grow text-left">{player.name}</span>
            <span className="text-sm opacity-70">
              Pot. {playerPower(player)}
            </span>
            <span className="badge badge-neutral">Liv. {player.level}</span>
          </>
        );
        return props.onSelect
          ? (
            <button
              type="button"
              key={player.usersessionid}
              className="flex items-center gap-3 bg-base-200 hover:bg-base-300 rounded-box p-2 w-full"
              onClick={() => props.onSelect?.(player)}
            >
              {row}
            </button>
          )
          : (
            <div
              key={player.usersessionid}
              className="flex items-center gap-3 bg-base-200 rounded-box p-2"
            >
              {row}
            </div>
          );
      })}
    </div>
  );
}

// daisyUI gives .fab a z-index of 999, so the overlay has to clear that or the
// floating buttons would sit on top of the dialog they opened.
export function AbsoluteSection(
  props: { show: Signal<boolean>; children: ComponentChildren },
) {
  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center">
      <div
        className="absolute inset-0 bg-black opacity-50"
        onClick={() => props.show.value = false}
      >
      </div>
      <div className="blur-none bg-[#fff7ed] p-6 rounded relative z-[1001]">
        {props.children}
      </div>
    </div>
  );
}

const QR_SIZE = 200;

export function QRCode(
  props: {
    code: string;
    canDelete: boolean;
    lanip?: string | null;
    origin?: string | null;
    ws: MutableRef<WebSocket | null>;
  },
) {
  const copied = useSignal(false);

  function copy() {
    navigator.clipboard.writeText(props.code).then(() => {
      copied.value = true;
      setTimeout(() => copied.value = false, 1000);
    });
  }

  // Pick the address another device can actually reach, in order:
  //  1. the configured public origin, when the app is hosted somewhere fixed
  //  2. the address this browser used - reachable by definition, and the only
  //     correct answer when the server is in a container, whose own detected
  //     address is a docker network one that nobody outside can route to
  //  3. the server-detected LAN IP, for when the page was opened on localhost
  const loc = typeof globalThis !== "undefined"
    ? globalThis.location
    : undefined;
  const proto = loc?.protocol ?? "http:";
  const port = loc?.port ? `:${loc.port}` : "";
  const seenHost = loc?.hostname;
  const isLoopback = seenHost == null || seenHost === "localhost" ||
    seenHost === "127.0.0.1" || seenHost === "[::1]" || seenHost === "::1";
  const host = (isLoopback ? props.lanip ?? seenHost : seenHost) ?? "localhost";
  const origin = props.origin ?? `${proto}//${host}${port}`;

  async function endGame() {
    if (!confirm("Terminare la partita per tutti i giocatori?")) return;
    const param = new URLSearchParams({ code: props.code });
    const response = await fetch(`/api/games?${param}`, { method: "DELETE" });
    if (response.ok) {
      props.ws.current?.send(JSON.stringify({ type: MessageType.DELETEGAME }));
      globalThis.location.href = "/";
    }
  }

  // SVG built locally by the qrcode library from our own game code, never from user input.
  const qrSvg = qrcode(`${origin}/?code=${props.code}`, {
    output: "svg",
    border: 0,
    light: "#fff7ed",
    dark: "#7c2808",
  })
    .replace("<svg", `<svg width="${QR_SIZE}" height="${QR_SIZE}"`);

  return (
    <div className="flex flex-col items-center justify-center gap-4">
      <div dangerouslySetInnerHTML={{ __html: qrSvg }}></div>
      <div
        className={(props.canDelete ? "justify-between" : "justify-center") +
          " flex gap-4 items-center w-full"}
      >
        {copied.value
          ? <p className="text-sm">Copiato</p>
          : (
            <p className="font-semibold text-2xl text-center" onClick={copy}>
              {props.code}
            </p>
          )}
        {props.canDelete && (
          <button
            type="button"
            className="btn btn-active btn-error"
            onClick={endGame}
          >
            <TbTrash class="w-6 h-6 text-[#fff7ed]" />
          </button>
        )}
      </div>
    </div>
  );
}

const DICE_FACES = [TbDice1, TbDice2, TbDice3, TbDice4, TbDice5, TbDice6];
export function Dice() {
  const value = useSignal(1); // 1..6
  const rolling = useSignal(false);

  const roll = () => {
    if (rolling.value) return;
    rolling.value = true;
    const start = Date.now();
    const step = () => {
      value.value = Math.floor(Math.random() * 6) + 1;
      if (Date.now() - start < 900) setTimeout(step, 80);
      else rolling.value = false;
    };
    step();
  };

  const Face = DICE_FACES[value.value - 1];
  return (
    <div className="flex flex-col items-center justify-center py-2 px-8 gap-6">
      <Face
        class={"w-28 h-28 text-[#7c2808] " +
          (rolling.value ? "animate-spin" : "")}
      />
      <button
        type="button"
        className="btn btn-neutral btn-wide"
        onClick={roll}
        disabled={rolling.value}
      >
        {rolling.value ? "..." : "Lancia"}
      </button>
    </div>
  );
}

// Labelled number with -/+ buttons, as used for the monster's stats.
export function Counter(
  { name, value }: { name: string; value: Signal<number> },
) {
  return (
    <div className="row-span-4">
      <p className="text-center">{name}</p>
      <p className="text-3xl font-extrabold text-center">{value}</p>
      <div className="join pt-3 flex justify-center">
        <button
          type="button"
          className="btn btn-neutral btn-sm join-item"
          onClick={() => {
            value.value--;
          }}
        >
          <TbMinus />
        </button>
        <button
          type="button"
          className="btn btn-neutral btn-sm join-item"
          onClick={() => {
            value.value++;
          }}
        >
          <TbPlus />
        </button>
      </div>
    </div>
  );
}

export const ToolBox = (props: { children: ComponentChildren }) => {
  // Fixed like the navbar and the dock. Sits above the dock (z-30) but below the
  // modal overlay, and is lifted clear of the dock's height.
  return (
    <div className="fab fixed! bottom-24 right-4 z-[35]">
      <div
        tabIndex={0}
        role="button"
        className="btn btn-lg btn-circle btn-secondary"
        aria-label="Strumenti"
      >
        <TbTools />
      </div>
      <div className="fab-close">
        <span className="btn btn-circle btn-lg btn-error" aria-label="Chiudi">
          ✕
        </span>
      </div>

      {props.children}
    </div>
  );
};

// Icon only: a visible caption next to the button read as part of the control and
// got tapped. The label stays as the accessible name for screen readers.
export const ToolBoxItem = (
  props: { label: string; onClick: () => void; children: ComponentChildren },
) => {
  return (
    <button
      type="button"
      className="btn btn-lg btn-circle"
      aria-label={props.label}
      onClick={props.onClick}
    >
      {props.children}
    </button>
  );
};

const signed = (n: number) => (n > 0 ? `+${n}` : String(n));

// Every card on the table with its modifier and effect note, plus the running
// totals of what helps and what hurts.
export function CardList(
  { cards, onRemove }: { cards: Card[]; onRemove?: (id: string) => void },
) {
  const plus = cards.filter((c) => c.modifier > 0)
    .reduce((s, c) => s + c.modifier, 0);
  const minus = cards.filter((c) => c.modifier < 0)
    .reduce((s, c) => s + c.modifier, 0);
  if (cards.length === 0) {
    return <p className="text-sm opacity-60">Nessuna carta in tavola</p>;
  }
  return (
    <div className="flex flex-col gap-1 w-full">
      {cards.map((c) => (
        <div
          key={c.id}
          className="flex items-start gap-2 bg-base-100 rounded-box p-2"
        >
          <span
            className={"badge " +
              (c.modifier > 0
                ? "badge-success"
                : c.modifier < 0
                ? "badge-error"
                : "badge-ghost")}
          >
            {signed(c.modifier)}
          </span>
          <div className="grow text-left">
            <div className="font-semibold">{c.name}</div>
            {c.note !== "" && <div className="text-xs opacity-70">{c.note}</div>}
          </div>
          {onRemove && (
            <button
              type="button"
              className="btn btn-ghost btn-xs"
              aria-label={`Rimuovi ${c.name}`}
              onClick={() => onRemove(c.id)}
            >
              <TbTrash />
            </button>
          )}
        </div>
      ))}
      <p className="text-sm text-right">
        Effetti: <b className="text-success">{signed(plus)}</b> /{" "}
        <b className="text-error">{signed(minus)}</b> ={" "}
        <b>{signed(plus + minus)}</b>
      </p>
    </div>
  );
}

// What each player has on the table, so everyone can read the others' cards.
export function TableSection({ players }: { players: Player[] }) {
  return (
    <div className="flex flex-col items-center gap-3 p-4 w-full">
      <h2 className="text-2xl font-semibold">Carte in tavola</h2>
      {players.length === 0 && <p className="opacity-60">Nessun giocatore</p>}
      {players.map((p) => (
        <div
          key={p.usersessionid}
          className="card bg-base-300 rounded-box p-3 w-full max-w-md gap-2"
        >
          <div className="flex items-center gap-3">
            <div className="avatar">
              <div className="w-10 rounded-full">
                <img src={p.avatar_url} />
              </div>
            </div>
            <span className="font-semibold grow">{p.name}</span>
            <span className="text-sm opacity-70">
              Liv. {p.level} + Eq. {p.equipaggiamento} + Carte{" "}
              {signed(cardsModifier(p))} = <b>{playerPower(p)}</b>
            </span>
          </div>
          <CardList cards={p.cards ?? []} />
        </div>
      ))}
    </div>
  );
}
