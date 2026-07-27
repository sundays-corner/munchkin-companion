// The QR code is an SVG this file generates itself from the game code, so the
// single dangerouslySetInnerHTML below never receives user-supplied markup.
// deno-lint-ignore-file react-no-danger
import { useSignal, createModel, useComputed, Signal } from "@preact/signals";
import type { ComponentChildren } from "preact";
import { TbDice1, TbDice2, TbDice3, TbDice4, TbDice5, TbDice6, TbMinus, TbPlus, TbTools, TbTrash } from "@preact-icons/tb";
import type { Player } from "@/backend/Interfaces.ts";
import { MessageType } from "@/backend/enum.ts";
import { qrcode } from "@libs/qrcode";
import { MutableRef } from "preact/hooks";

export function Classifica(props: {players : Player[]}) {
	const ranked = [...props.players].sort((a, b) => b.level - a.level);
	return <div className="flex flex-col gap-2 w-full max-w-md">
		<h2 className="text-2xl font-semibold text-center">Giocatori ({ranked.length})</h2>
		{ranked.length === 0 && <p className="text-center opacity-60">Nessun giocatore connesso</p>}
		{ranked.map((player) => (
			<div key={player.usersessionid} className="flex items-center gap-3 bg-base-200 rounded-box p-2">
				<div className="avatar">
					<div className="w-10 rounded-full"><img src={player.avatar_url} /></div>
				</div>
				<span className="font-semibold grow">{player.name}</span>
				<span className="text-sm opacity-70">Pot. {player.level + player.equipaggiamento}</span>
				<span className="badge badge-neutral">Liv. {player.level}</span>
			</div>
		))}
	</div>
}

export function AbsoluteSection(props : {show : Signal<boolean>, children : ComponentChildren}) {
	return <div className="fixed inset-0 z-40 flex items-center justify-center">
		<div className="absolute inset-0 bg-black opacity-50" onClick={() => props.show.value = false}></div>
		<div className="blur-none bg-[#fff7ed] p-6 rounded relative z-50">
		{props.children}
		</div>
	</div>
}

export function QRCode(props : {code: string, size : string, canDelete: boolean, lanip?: string | null, ws : MutableRef<WebSocket|null> }) {
	const copied = useSignal(false);

  function copy() {
    navigator.clipboard.writeText(props.code).then(() => {
		copied.value = true;
		setTimeout(() => copied.value = false, 1000);
		});
	}

  // Point other devices at the host's LAN IP (detected server-side), keeping the
  // current protocol/port. Falls back to whatever the page was opened with.
  const loc = typeof globalThis !== "undefined" ? globalThis.location : undefined;
  const proto = loc?.protocol ?? "http:";
  const port = loc?.port ? `:${loc.port}` : "";
  const host = props.lanip ?? loc?.hostname ?? "localhost";
  const origin = `${proto}//${host}${port}`;

  async function endGame() {
    if (!confirm("Terminare la partita per tutti i giocatori?")) return;
    const param = new URLSearchParams({ code: props.code });
    const response = await fetch(`/api/games?${param}`, { method: "DELETE" });
    if (response.ok) {
		props.ws.current?.send(JSON.stringify({type: MessageType.DELETEGAME}));
		globalThis.location.href = "/"; 
	}
  }

	// SVG built locally by the qrcode library from our own game code, never from user input.
	const qrSvg = qrcode(`${origin}/?code=${props.code}`, { output: "svg", border: 0, light: "#fff7ed", dark: "#7c2808" })
		.replace("<svg", `<svg width="${props.size}" height="${props.size}"`);

	return <div  className="flex flex-col items-center justify-center gap-4" >
	<div dangerouslySetInnerHTML={{__html : qrSvg}}></div>
	<div className={(props.canDelete ? "justify-between" : "justify-center") + " flex gap-4 items-center w-full"}>
		{copied.value ? <p className="text-sm">Copiato</p> : <p className="font-semibold text-2xl text-center" onClick={copy}>{props.code}</p>}
		{props.canDelete && <button type="button" className="btn btn-active btn-error" onClick={endGame}><TbTrash class="w-6 h-6 text-[#fff7ed]" /></button>}
	</div>
	</div>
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
			if (Date.now() - start < 900) { setTimeout(step, 80); }
			else { rolling.value = false; }
		};
		step();
	};

	const Face = DICE_FACES[value.value - 1];
	return (
		<div className="flex flex-col items-center justify-center py-2 px-8 gap-6">
			<Face class={"w-28 h-28 text-[#7c2808] " + (rolling.value ? "animate-spin" : "")} />
			<button type="button" className="btn btn-neutral btn-wide" onClick={roll} disabled={rolling.value}>
				{rolling.value ? "..." : "Lancia"}
			</button>
		</div>
	);
}

export const BattleModel = createModel((init : {level : number, oggetti: number, modificatore: number}) => {
	const battler = useSignal(init);
	const totalpower = useComputed(() => battler.value.level + battler.value.modificatore + battler.value.oggetti);
	
	return {
		battler,
		totalpower,
		increase(attribute : "level" | "oggetti" | "modificatore") {
			battler.value = { ...battler.value, [attribute]: battler.value[attribute] + 1 };
		},
		decrease(attribute : "level" | "oggetti" | "modificatore") {
			battler.value = { ...battler.value, [attribute]: battler.value[attribute] - 1 };
		}
	};
});
export type BattleModelInstance = InstanceType<typeof BattleModel>;

export function ParameterEditor( {name, model, parameter} : {name: string, model: BattleModelInstance, parameter: "level" | "oggetti" | "modificatore"} ) {
	return (
	<div className="row-span-4">
		<p className="text-center">{name}</p>
		<p className="text-3xl font-extrabold text-center">{model.battler.value[parameter]}</p>
		<div className="join pt-3 flex justify-center">
			<button type="button" className="btn btn-neutral btn-sm join-item" onClick={() => {model.decrease(parameter)}}><TbMinus /></button>
			<button type="button" className="btn btn-neutral btn-sm join-item" onClick={() => {model.increase(parameter)}}><TbPlus/></button>
		</div>
	</div>);
}

export const ToolBox = (props : {children : ComponentChildren}) => {
	return (
		<div className="fab absolute! z-39">
		<div tabIndex={0} role="button" className="btn btn-lg btn-circle btn-secondary"><TbTools /></div>
		<div className="fab-close"> Close <span className="btn btn-circle btn-lg btn-error">✕</span></div>

		{props.children}
		</div>
	)
}