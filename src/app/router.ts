/** Tiny hash-based router — simplest option for GitHub Pages subpath hosting (spec §19). */

export interface Route {
  path: string;
  title: string;
  /** A page opened from a tab rather than a tab itself; sets the direction of the transition. */
  nested?: boolean;
  /** `param` is the remainder of the hash after the route's first segment (e.g. `exercise/pushup`). */
  render: (outlet: HTMLElement, param?: string) => void | Promise<void>;
}

export const ROUTE_CHANGED = 'route:changed';

export class Router {
  private readonly routes = new Map<string, Route>();
  private readonly aliases = new Map<string, string>();
  private navSeq = 0;
  private depth = 0;

  constructor(
    private readonly outlet: HTMLElement,
    private readonly fallback = 'home',
  ) {}

  add(route: Route): this {
    this.routes.set(route.path, route);
    return this;
  }

  /** Map an old/alternate path onto an existing route (keeps deep links working). */
  alias(from: string, to: string): this {
    this.aliases.set(from, to);
    return this;
  }

  start(): void {
    window.addEventListener('hashchange', () => void this.resolve(true));
    void this.resolve(false);
  }

  navigate(path: string): void {
    if (this.currentPath() === path) {
      void this.resolve(true);
    } else {
      window.location.hash = `#/${path}`;
    }
  }

  currentPath(): string {
    const raw = window.location.hash.replace(/^#\/?/, '').split('?')[0];
    return raw || this.fallback;
  }

  private async resolve(userNavigation: boolean): Promise<void> {
    const seq = ++this.navSeq;
    const path = this.currentPath();
    let route = this.lookup(path);
    let param: string | undefined;
    if (!route) {
      // Try matching by first segment, passing the rest as a param (e.g. `exercise/pushup`).
      const slash = path.indexOf('/');
      if (slash > 0) {
        route = this.lookup(path.slice(0, slash));
        param = path.slice(slash + 1) || undefined;
      }
    }
    route = route ?? this.routes.get(this.fallback);
    if (!route) return;

    // Each navigation renders into its own container. If a slow (async) screen finishes after the
    // user has already moved on, it appends into a detached node instead of under the new screen.
    const view = document.createElement('div');
    view.className = 'route-view';
    const depth = route.nested || param ? 1 : 0;
    if (userNavigation && depth !== this.depth)
      view.dataset.direction = depth > this.depth ? 'forward' : 'back';
    this.depth = depth;
    this.outlet.replaceChildren(view);
    window.scrollTo({ top: 0 });
    // Announce the route early so chrome (nav highlight, hidden nav) updates without waiting on data.
    window.dispatchEvent(new CustomEvent(ROUTE_CHANGED, { detail: { path: route.path } }));

    try {
      await route.render(view, param);
    } catch {
      if (seq !== this.navSeq) return;
      const title = document.createElement('h1');
      title.className = 'screen__title';
      title.textContent = 'Could not load this screen';
      const message = document.createElement('p');
      message.textContent = 'Check device storage and try again.';
      const back = document.createElement('a');
      back.href = '#/home';
      back.className = 'btn';
      back.textContent = 'Back to Home';
      view.replaceChildren(title, message, back);
    }
    if (seq !== this.navSeq) return;
    document.title = `Forma — ${route.title}`;

    // Move focus to the new screen's heading so keyboard/screen-reader users land on the content.
    if (userNavigation) {
      const heading = view.querySelector<HTMLElement>('h1');
      if (heading) {
        heading.setAttribute('tabindex', '-1');
        heading.focus({ preventScroll: true });
      }
    }
  }

  private lookup(path: string): Route | undefined {
    return this.routes.get(this.aliases.get(path) ?? path);
  }
}
