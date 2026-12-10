import { PresentVerseData, PresentationCommand } from "../types";

type Message =
  | { type: "show-verse"; data: PresentVerseData }
  | { type: "command"; cmd: PresentationCommand }
  | { type: "verse-navigate"; dir: "next" | "prev" }
  | { type: "hello" }
  | { type: "ping" }
  | { type: "bye" };

const CHANNEL_NAME = "biblia-verbo-presentation";

/**
 * Ponte entre a aba do operador e a aba de apresentação (Tela 2), via
 * BroadcastChannel (mesma origem, sem servidor).
 *
 * - BroadcastChannel não tem histórico: guardamos o estado atual (tema, fonte,
 *   verso no ar, tela preta/logo) e reenviamos tudo quando a Tela 2 diz "hello"
 *   (ela recarregou ou acabou de abrir).
 * - Quando a aba do operador recarrega, ela manda "ping"; se a Tela 2 estiver
 *   aberta, responde "hello" e o status volta a mostrar "Tela 2 aberta".
 */
class PresentationBus {
  private channel: BroadcastChannel;
  private listeners = new Set<(msg: Message) => void>();
  private openListeners = new Set<(open: boolean) => void>();
  private lastVerse: PresentVerseData | null = null;
  private theme: PresentationCommand | null = null;
  private fontSize: PresentationCommand | null = null;
  /** clear (logo) ou black; some quando um verso novo vai ao ar. */
  private display: PresentationCommand | null = null;
  private open = false;
  private isPresenter = false;

  constructor() {
    this.channel = new BroadcastChannel(CHANNEL_NAME);
    this.channel.onmessage = (e) => this.handle(e.data as Message);
    // Operador recém-carregado pergunta se a Tela 2 já está aberta.
    queueMicrotask(() => {
      if (!this.isPresenter) this.channel.postMessage({ type: "ping" });
    });
  }

  private remember(cmd: PresentationCommand) {
    if (cmd.type === "theme") this.theme = cmd;
    else if (cmd.type === "fontSize") this.fontSize = cmd;
    else if (cmd.type === "clear" || cmd.type === "black") this.display = cmd;
  }

  private resendState() {
    if (this.theme) this.channel.postMessage({ type: "command", cmd: this.theme });
    if (this.fontSize) this.channel.postMessage({ type: "command", cmd: this.fontSize });
    if (this.lastVerse) this.channel.postMessage({ type: "show-verse", data: this.lastVerse });
    if (this.display) this.channel.postMessage({ type: "command", cmd: this.display });
  }

  private handle(msg: Message) {
    if (msg.type === "ping") {
      if (this.isPresenter) this.channel.postMessage({ type: "hello" });
      return;
    }
    if (msg.type === "hello") {
      if (this.isPresenter) return;
      this.setOpen(true);
      this.resendState();
      return;
    }
    if (msg.type === "bye") {
      if (!this.isPresenter) this.setOpen(false);
      return;
    }
    if (msg.type === "show-verse") {
      this.lastVerse = msg.data;
      this.display = null;
    }
    if (msg.type === "command") this.remember(msg.cmd);
    this.listeners.forEach((l) => l(msg));
  }

  private setOpen(v: boolean) {
    if (this.open === v) return;
    this.open = v;
    this.openListeners.forEach((l) => l(v));
  }

  get isOpen() {
    return this.open;
  }

  onOpenChange(cb: (open: boolean) => void): () => void {
    this.openListeners.add(cb);
    return () => { this.openListeners.delete(cb); };
  }

  subscribe(cb: (msg: Message) => void): () => void {
    this.listeners.add(cb);
    return () => { this.listeners.delete(cb); };
  }

  sendVerse(data: PresentVerseData) {
    this.lastVerse = data;
    this.display = null;
    this.channel.postMessage({ type: "show-verse", data });
  }

  sendCommand(cmd: PresentationCommand) {
    this.remember(cmd);
    this.channel.postMessage({ type: "command", cmd });
  }

  requestNavigate(dir: "next" | "prev") {
    this.channel.postMessage({ type: "verse-navigate", dir });
  }

  // Chamado pela própria aba de apresentação ao montar / desmontar.
  announceOpen() {
    this.isPresenter = true;
    this.channel.postMessage({ type: "hello" });
  }

  announceClosed() {
    this.channel.postMessage({ type: "bye" });
  }
}

export const presentationBus = new PresentationBus();
export type { Message as PresentationMessage };
