import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import LandingPage from "../components/landing-page";
import SessionApp from "../components/session-app";
import "../app/globals.css";
import "../app/admin-login.css";

type Page = "home" | "guest" | "login" | "admin-discover" | "studio" | "saved" | "design" | "ai";
type DesignMessage = { type: string; page?: Page; css?: string; text?: Record<string, string>; portrait?: string };
let design: DesignMessage = { type: "zimo-design-update", text: {} };
let observer: MutationObserver;
let queued = false;

function updateText(selector: string, value?: string) {
  if (typeof value !== "string") return;
  document.querySelectorAll(selector).forEach(element => {
    if (element.textContent !== value) element.textContent = value;
  });
}

function applyDesign() {
  observer?.disconnect();
  const text: Record<string, string> = { ...design.text, name: design.text?.name || "ZIMO SESSIONS", creator: design.text?.creator || "Zimo" };
  updateText(".lp-hero-copy > p", text.tagline);
  updateText(".lp-project-intro > div > p:first-child", text.projectIntro);
  updateText(".lp-project-intro > div > p:nth-child(2)", text.projectDescription);
  updateText(".lp-zimo-copy > p:not(.lp-zimo-lead):first-of-type", text.bio);
  // The lead paragraph precedes the biography.
  updateText(".lp-zimo-copy > p:nth-of-type(2)", text.bio);
  updateText(".lp-zimo-copy > p:nth-of-type(3)", text.projectStory);
  if (typeof text.heroTitle === "string") {
    const heading = document.querySelector("#lp-hero-title");
    if (heading && heading.textContent !== text.heroTitle) {
      heading.textContent = text.heroTitle;
      (heading as HTMLElement).style.whiteSpace = "pre-line";
    }
  }
  if (text.name) {
    document.querySelectorAll(".lp-brand > span:nth-child(2), .brand-wordmark").forEach(element => {
      const first = text.name.split(" ")[0];
      const rest = text.name.split(" ").slice(1).join(" ") || "SESSIONS";
      if (element.getAttribute("data-design-name") === text.name) return;
      element.textContent = first;
      const sub = document.createElement("span"); sub.textContent = rest;
      if (element.classList.contains("brand-wordmark")) sub.className = "brand-sub";
      element.append(sub); element.setAttribute("data-design-name", text.name);
    });
    updateText(".page-footer > span:first-child", text.name);
    updateText(".dl-preview-nav > strong", text.name);
    updateText(".zt-label-name", text.name);
    updateText(".lp-sample-record small", text.name);
    const loginBrand = document.querySelector(".admin-login-brand");
    if (loginBrand?.firstChild?.nodeType === Node.TEXT_NODE) loginBrand.firstChild.textContent = `${text.name.split(" ")[0]} `;
    updateText(".admin-login-brand > span", text.name.split(" ").slice(1).join(" ") || "SESSIONS");
  }
  if (text.creator) {
    const title = document.querySelector("#zimo-title");
    if (title && title.getAttribute("data-design-creator") !== text.creator) {
      title.textContent = `Meet ${text.creator}.`;
      title.append(document.createElement("br"));
      const em = document.createElement("em"); em.textContent = "Always curious."; title.append(em);
      title.setAttribute("data-design-creator", text.creator);
    }
    updateText(".lp-portrait-caption > span:first-child", `FIG. 01 — ${text.creator.toUpperCase()}`);
    updateText(".lp-portrait-placeholder > strong", `${text.creator}'s portrait goes here.`);
    updateText(".admin-login-card h1 em", `${text.creator}.`);
    updateText(".lp-footer > div:first-child > span", `AN INDEPENDENT PROJECT BY ${text.creator.toUpperCase()}.`);
    const setFirstText = (selector: string, value: string) => document.querySelectorAll(selector).forEach(element => {
      const node = Array.from(element.childNodes).find(child => child.nodeType === Node.TEXT_NODE && child.textContent?.trim());
      if (node && node.textContent !== value) node.textContent = value;
    });
    setFirstText('a[href="#zimo"]', `Meet ${text.creator} `);
    setFirstText('.studio-heading h1', `Your turn, ${text.creator}`);
    document.querySelectorAll('.nav-link').forEach(element => {
      const node = Array.from(element.childNodes).find(child => child.nodeType === Node.TEXT_NODE && child.textContent?.includes("Studio"));
      if (node) node.textContent = `${text.creator}'s Studio`;
    });
  }
  const portrait = document.querySelector(".lp-portrait");
  if (portrait) {
    portrait.classList.toggle("design-has-portrait", Boolean(design.portrait));
    let img = portrait.querySelector<HTMLImageElement>("img.design-portrait");
    if (design.portrait) {
      if (!img) { img = document.createElement("img"); img.className = "design-portrait"; portrait.append(img); }
      if (img.getAttribute("src") !== design.portrait) img.src = design.portrait;
      img.alt = `${text.creator || "Zimo"}, project creator`;
    } else img?.remove();
  }
  observer?.observe(document.getElementById("root")!, { childList: true, subtree: true });
  queued = false;
}

function LoginPreview({ enter }: { enter: () => void }) {
  return <main className="admin-login-page">
    <a className="admin-login-brand" href="/">ZIMO <span>SESSIONS</span><i>✳</i></a>
    <section className="admin-login-card">
      <div className="admin-login-record" aria-hidden="true"><span>Z</span></div>
      <p className="admin-login-eyebrow">BEHIND THE SOUND</p>
      <h1>Welcome back,<br /><em>Zimo.</em></h1>
      <p className="admin-login-intro">Your music. Your choices. Your studio.</p>
      <form className="admin-login-form" onSubmit={event => { event.preventDefault(); enter(); }}>
        <label htmlFor="preview-username">Username</label><input id="preview-username" defaultValue="admin" autoComplete="off" />
        <label htmlFor="preview-password">Password</label><input id="preview-password" type="password" placeholder="Design preview — no password needed" autoComplete="off" />
        <button type="submit">Preview the studio <span>↗</span></button>
      </form>
      <p className="admin-login-intro" style={{ fontSize: 12 }}>This is the login screen preview. No account is created or authenticated.</p>
      <a className="admin-guest-link" href="/app">Just here to listen? Continue as a guest ↗</a>
    </section>
    <p className="admin-login-footer">A LITTLE MUSIC. A LITTLE MORE YOU.</p>
  </main>;
}

function App() {
  const [page, setPage] = useState<Page>("home");
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const navigate = (next: Page, hash?: string) => {
      setPage(next); setRevision(value => value + 1);
      window.scrollTo(0, 0);
      parent.postMessage({ type: "zimo-preview-page", page: next }, "*");
      if (hash) setTimeout(() => document.getElementById(hash)?.scrollIntoView({ behavior: "smooth" }), 120);
    };
    const route = (path: string) => {
      const url = new URL(path, "https://design.invalid");
      navigate(url.pathname === "/app" ? "guest" : url.pathname === "/admin/login" ? "login" : url.pathname === "/admin" ? "studio" : "home", url.hash.slice(1));
    };
    const click = (event: MouseEvent) => {
      const anchor = (event.target as Element).closest<HTMLAnchorElement>("a[href]");
      const href = anchor?.getAttribute("href");
      if (!href || (!href.startsWith("/") && !href.startsWith("#"))) return;
      event.preventDefault();
      if (href.startsWith("#")) document.getElementById(href.slice(1))?.scrollIntoView({ behavior: "smooth" });
      else route(href);
    };
    const message = (event: MessageEvent<DesignMessage>) => {
      if (event.source !== parent) return;
      const data = event.data;
      if (data?.type === "zimo-preview-navigate" && data.page) navigate(data.page);
      if (data?.type === "zimo-design-update") {
        design = data;
        let style = document.getElementById("design-overrides");
        if (!style) { style = document.createElement("style"); style.id = "design-overrides"; document.head.append(style); }
        style.textContent = data.css || "";
        applyDesign();
      }
    };
    const logout = () => navigate("guest");
    document.addEventListener("click", click, true);
    window.addEventListener("message", message);
    window.addEventListener("zimo-preview-navigate", logout);
    observer = new MutationObserver(() => { if (!queued) { queued = true; requestAnimationFrame(applyDesign); } });
    observer.observe(document.getElementById("root")!, { childList: true, subtree: true });
    parent.postMessage({ type: "zimo-preview-ready" }, "*");
    return () => { document.removeEventListener("click", click, true); window.removeEventListener("message", message); window.removeEventListener("zimo-preview-navigate", logout); observer.disconnect(); };
  }, []);
  const viewChanged = (view: string) => parent.postMessage({ type: "zimo-preview-page", page: view === "discover" ? "admin-discover" : view }, "*");
  return page === "home" ? <LandingPage key={`home-${revision}`} isAdmin={false} />
    : page === "login" ? <LoginPreview enter={() => { setPage("studio"); setRevision(x => x + 1); }} />
    : <SessionApp key={`${page}-${revision}`} role={page === "guest" ? "guest" : "admin"} displayName={page === "guest" ? "Guest" : "Zimo"} initialView={page === "guest" || page === "admin-discover" ? "discover" : page} previewMode onViewChange={page === "guest" ? undefined : viewChanged} />;
}

createRoot(document.getElementById("root")!).render(<App />);
