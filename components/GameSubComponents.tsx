import { Player } from "@/backend/interfaces.ts";
import { qrcode } from "@libs/qrcode";
import { TbTrash } from "@preact-icons/tb";
import { useSignal } from "@preact/signals";

export function Classifica(props: {players : Player[]}) {
	return <div className="flex flex-col">
		classifica
		{props.players.forEach((player) => {
			return player.name;
		})}
	</div>
}

export function AbsoluteSection(props : any) {

	return <div className="absolute w-screen h-screen flex items-center justify-center">
		<div className="absolute  w-screen h-screen bg-black z-10 opacity-50" onClick={() => props.show.value = false}></div>
		<div className="blur-none bg-[#fff7ed] p-6 rounded z-11">
		{props.children}
		</div>
	</div>
}

export function QRCode(props : {code: string, size : string}) {
	const copied = useSignal(false);

  function copy() {
    navigator.clipboard.writeText(props.code).then(() => {
		copied.value = true;
		setTimeout(() => copied.value = false, 1000);
		});
	}

	return <div  className="flex flex-col items-center justify-center gap-4" >
	<div style={{}} dangerouslySetInnerHTML={{__html : qrcode(`http://127.0.0.1:5173/?code=${props.code}`, { output: "svg",  border: 0, light: "#fff7ed", dark: "#7c2808"}).replace("<svg",'<svg width="'+props.size+'" height="'+props.size+'"')}}></div>
	<div className="flex gap-4 items-center justify-between w-full">
		{copied.value ? <p className="text-sm">Copiato</p> : <p className="font-semibold text-2xl text-center" onClick={copy}>{props.code}</p>}
		<button type="button" className="btn btn-active btn-error"><TbTrash style={{color: "#fff7ed"}} className="w-6 h-6" /></button>
	</div>
	</div>
}

export function Dice() {
	const diceRoll = useSignal("-");

	const rand = () => { 
		const val = Math.floor(Math.random() * 6) + 1;
		diceRoll.value = val.toString(); 
	}

	return (<div  className="flex flex-col items-center justify-center py-2 px-8 gap-4" >
		<p className="text-5xl">{diceRoll.value}</p>
		<button type="button" className="btn" onClick={rand}>Lancia</button>
	</div>)
}