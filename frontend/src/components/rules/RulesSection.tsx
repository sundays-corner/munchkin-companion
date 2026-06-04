import { useState } from 'react';
import { Card } from '../ui/Card';

const RULES = [
  {
    id: 'setup',
    icon: '🎲',
    title: 'Setup',
    content: `Divide le carte in due mazzi: **Porte** (dorso con porta) e **Tesori** (dorso con sacchetto). Mescola entrambi.\n\nDistribuisci a ogni giocatore **4 carte Porta** e **4 carte Tesoro** (rimangono in mano, non si mostrano).\n\nOgni giocatore parte come **Umano senza classe** al **Livello 1**.\n\nDetermina il primo giocatore (dado più alto), poi si procede in senso orario.`,
  },
  {
    id: 'objective',
    icon: '🏆',
    title: 'Obiettivo',
    content: `Raggiungi il **Livello 10** uccidendo un mostro.\n\nNon puoi vincere con bonus, oggetti o carte "Sali di un Livello" fuori dal combattimento: l'ultimo livello deve arrivare dall'uccisione di un mostro. Se sei già al livello 9, puoi usare carte di potenziamento durante un combattimento e vincere a livello 10, ma solo se quel mostro muore.`,
  },
  {
    id: 'turn',
    icon: '🔄',
    title: 'Struttura del Turno',
    content: `1. **Calcia la Porta**: pesca una carta Porta faccia in su.\n   • È un Mostro → combatti subito.\n   • È una Maledizione → si applica immediatamente.\n   • Altro → prendila in mano.\n\n2. **Cerca Guai o Saccheggia la Stanza**:\n   • Se non hai combattuto: puoi giocare un Mostro dalla mano (Cerca Guai).\n   • Oppure: pesca una carta Porta faccia in giù (Saccheggia la Stanza).\n\n3. **Carità**: scarta le carte in eccesso fino a 5 in mano. Le carte scartate vanno al giocatore con il livello più basso (non a te stesso). In caso di parità, il giocatore attivo sceglie.`,
  },
  {
    id: 'combat',
    icon: '⚔️',
    title: 'Combattimento',
    content: `**Forza di Combattimento = Livello + bonus da oggetti + bonus da carte giocate**\n\nSe la tua forza è **strettamente maggiore** di quella del mostro → vinci. In caso di **parità vince il mostro**.\n\n**Vittoria**: ottieni tanti Tesori quanti indicati sulla carta del mostro e sali di livello (di norma 1, a volte di più).\n\nDurante il combattimento puoi:\n• Giocare oggetti dalla mano.\n• Usare carte "Sali di un Livello".\n• Chiedere aiuto a un altro giocatore.\n• Gli altri giocatori possono potenziare il mostro con carte Potenziamento Mostro.\n\n**Non puoi** vendere oggetti, equipaggiarti o scambiarti cose durante il combattimento.\n\n**Non-Morti**: qualsiasi giocatore può aggiungere un mostro Non-Morto dalla propria mano a un combattimento in cui c'è già un altro Non-Morto — senza usare una carta Mostro Errante.\n\nUn combattimento non può essere abbandonato: o vinci, o fuggi.`,
  },
  {
    id: 'escape',
    icon: '🏃',
    title: 'Fuga',
    content: `Se non riesci a sconfiggere il mostro, devi tentare la fuga.\n\nLancia **1d6**: con **5 o 6** fuggi senza conseguenze.\n\nCon **1–4** il mostro compie le sue **Cattiverie** (indicate sulla carta). In genere si perde un livello, oggetti o altro.\n\nSe fuggi da **più mostri contemporaneamente**, tiri il dado separatamente per ognuno (nell'ordine che scegli tu).\n\nNessun giocatore viene eliminato dalla partita: si continua sempre, anche senza oggetti e al livello 1.`,
  },
  {
    id: 'help',
    icon: '🤝',
    title: 'Aiuto in Combattimento',
    content: `Puoi chiedere aiuto a **un solo** altro giocatore durante il tuo combattimento. L'alleato deve accettare e la ricompensa (tesori, livelli) va negoziata prima di accettare — puoi offrire oggetti che porti o parte dei tesori del mostro.\n\nLe forze si sommano. Se vincete, i Tesori si pescano **faccia in su** (visibili a tutti) e si dividono come concordato; i Livelli vanno solo al giocatore attivo (salvo abilità speciali come quella dell'Elfo).\n\nSe anche con l'alleato non si vince, entrambi devono fuggire separatamente.`,
  },
  {
    id: 'curses',
    icon: '🪄',
    title: 'Maledizioni',
    content: `Le Maledizioni sono carte Porta.\n\n**Pescata faccia in su** (Calcia la Porta): si applica immediatamente al giocatore di turno, poi si scarta.\n\n**Pescata faccia in giù** (Saccheggia la Stanza) o ricevuta in altro modo: va **in mano** e può essere giocata su **qualsiasi giocatore in qualsiasi momento** — anche durante il combattimento di un altro.\n\nSe una Maledizione riguarda qualcosa che non possiedi (es. "perdi il tuo elmo" ma non hai un elmo), **ignorala e scartala**.\n\nAlcune Maledizioni hanno effetti persistenti: restano attive finché la condizione non si risolve (o finché non muori, a meno che l'effetto non sia permanente).`,
  },
  {
    id: 'levels',
    icon: '⬆️',
    title: 'Livelli',
    content: `Il gioco va dal **Livello 1** al **Livello 10**.\n\n**Si sale di livello**:\n• Uccidendo un mostro (di norma +1, alcuni mostri danno +2).\n• Con carte "Sali di un Livello".\n• Con abilità di classe o razza.\n• **Vendendo oggetti**: durante il tuo turno (non in combattimento) puoi scartare oggetti per un valore totale di almeno **1.000 monete d'oro** per guadagnare **1 livello**. Non puoi raggiungere il Livello 10 in questo modo.\n\n**Si scende di livello**:\n• Con maledizioni o Cattiverie dei mostri.\n• Non si può scendere sotto il Livello 1.`,
  },
  {
    id: 'death',
    icon: '💀',
    title: 'Morte',
    content: `La morte avviene solo quando le **Cattiverie** di un mostro lo indicano esplicitamente (es. "Sei Morto"). Non ogni sconfitta o fuga porta alla morte.\n\n**Cosa perdi**:\n• Tutti gli **oggetti equipaggiati**.\n• Tutte le **carte in mano**.\n\n**Cosa mantieni**:\n• Il tuo **Livello attuale**.\n• La tua **Classe** e la tua **Razza**.\n• Le **Maledizioni con effetto permanente** (es. Cambio di Sesso, Mani Piccole).\n\n**Saccheggio del Cadavere**: gli altri giocatori, a partire da quello di livello più alto, scelgono a turno **una carta** tra i tuoi oggetti in gioco e le carte in mano. Le carte rimanenti si scartano. Finché sei morto non puoi ricevere carte né livelli.\n\n**Come si riparte**:\nAl tuo prossimo turno peschi **4 carte Porta** e **4 carte Tesoro** e ricominci normalmente.`,
  },
  {
    id: 'items',
    icon: '🎒',
    title: 'Oggetti e Equipaggiamento',
    content: `Gli oggetti hanno slot: **un'arma a 2 mani** (o due a 1 mano), **un'armatura**, **un elmo**, **una calzatura**, **un accessorio**.\n\nAlcuni oggetti sono **Grandi (Big)**: puoi portarne solo uno alla volta, salvo tu sia un Nano o abbia una carta speciale.\n\nAlcuni oggetti hanno restrizioni di **Classe** o **Sesso**: non puoi usarli se non soddisfi il requisito.\n\nGli oggetti in mano **non equipaggiati** non danno bonus; devono essere giocati sul tavolo per contare.`,
  },
  {
    id: 'gender',
    icon: '♀♂',
    title: 'Sesso',
    content: `Ogni giocatore inizia con il proprio sesso reale. Alcuni oggetti e mostri hanno effetti diversi in base al sesso.\n\nIl sesso può cambiare per effetto di una **Maledizione "Cambio di Sesso"** (applicata involontariamente) o di certi oggetti specifici.\n\nNon c'è un vantaggio oggettivo nel sesso: dipende dalle carte in gioco.`,
  },
  {
    id: 'classes',
    icon: '🧙',
    title: 'Classi',
    content: `Puoi avere **una sola classe** alla volta. Puoi perderla con una maledizione.\n\n**Guerriero** — Berserker: scarta 2 carte qualsiasi per aggiungere +1 alla tua forza di combattimento. Puoi farlo più volte nello stesso combattimento.\n\n**Mago** — Lancia un Incantesimo: usa qualsiasi carta oggetto dalla mano come se fosse un oggetto monouso (effetto istantaneo, poi scartala). Non puoi usare questa abilità se indossi armatura.\n\n**Ladro** — Pugnalata alla Schiena: durante il combattimento di un altro giocatore, puoi aggiungere +2 alla forza del mostro. Se quel giocatore fugge, rubi una carta dalla sua mano.\n\n**Chierico** — Scaccia i Non-Morti: scarta 3 carte qualsiasi per distruggere automaticamente un mostro Non-Morto (senza tesori né livello).`,
  },
  {
    id: 'races',
    icon: '🧝',
    title: 'Razze',
    content: `Puoi avere **una sola razza** alla volta. Puoi perderla con una maledizione.\n\n**Elfo** — ogni volta che aiuti un altro giocatore a uccidere un mostro, sali di **1 livello** (in aggiunta ai tesori concordati).\n\n**Nano** — puoi portare un numero illimitato di oggetti **Grandi**.\n\n**Halfling** — puoi scartare 1 carta qualsiasi per fuggire **automaticamente** da un mostro, senza lanciare il dado.\n\n**Umano** — nessun potere speciale, ma nessuna restrizione razziale.`,
  },
  {
    id: 'cards',
    icon: '🃏',
    title: 'Tipi di Carte',
    content: `Il mazzo è diviso in due pile:\n\n**Carte Porta** (dorso con porta): Mostri, Maledizioni, Classi, Razze, Potenziamenti Mostro.\n\n**Carte Tesoro** (dorso con sacchetto): Oggetti equipaggiabili, oggetti monouso, carte "Sali di un Livello".\n\nI Tesori si pescano **solo** come ricompensa da combattimento (o da carte specifiche). Le carte Porta si pescano all'inizio del turno o con "Saccheggia la Stanza".`,
  },
  {
    id: 'summary',
    icon: '📋',
    title: 'Riassunto Rapido',
    content: `1. **Calcia la Porta** — pesca una carta Porta faccia in su\n2. Combatti il mostro (o tienila in mano)\n3. **Cerca Guai** (gioca un mostro dalla mano) oppure **Saccheggia la Stanza** (pesca una Porta faccia in giù)\n4. Vinci: prendi i Tesori indicati sul mostro, sali di livello\n5. Perdi: fuggi (5–6 sul d6) o subisci le Cattiverie\n6. **Carità**: scarta fino a 5 carte, l'eccesso va al giocatore di livello più basso`,
  },
];

export function RulesSection() {
  const [open, setOpen] = useState<string | null>('objective');

  return (
    <div className="space-y-2">
      <div className="text-center mb-4">
        <h2 className="font-display text-2xl font-black text-brown">📖 Regole di Munchkin</h2>
        <p className="font-body text-brown/50 text-sm mt-1">Regolamento base — nessuna espansione</p>
      </div>

      {RULES.map((rule) => (
        <Card key={rule.id} className="overflow-hidden">
          <button
            className="w-full flex items-center justify-between text-left"
            onClick={() => setOpen(open === rule.id ? null : rule.id)}
          >
            <div className="flex items-center gap-3">
              <span className="text-2xl">{rule.icon}</span>
              <span className="font-display font-bold text-brown text-base">{rule.title}</span>
            </div>
            <span className={`text-gold font-bold text-xl transition-transform duration-200 ${open === rule.id ? 'rotate-180' : ''}`}>
              ▾
            </span>
          </button>

          {open === rule.id && (
            <div className="mt-3 pt-3 border-t border-gold/20 space-y-1.5">
              {rule.content.split('\n').map((line, i) => (
                <p key={i} className={`font-body text-sm leading-relaxed ${line === '' ? 'mt-1' : 'text-brown/80'}`}>
                  {line.replace(/\*\*(.+?)\*\*/g, (_, t) => t).split(/(\*\*[^*]+\*\*)/).map((part, j) =>
                    /^\*\*/.test(part)
                      ? <strong key={j} className="text-brown font-semibold">{part.replace(/\*\*/g, '')}</strong>
                      : part
                  )}
                </p>
              ))}
            </div>
          )}
        </Card>
      ))}
    </div>
  );
}
