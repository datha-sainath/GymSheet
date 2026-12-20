import React, { useEffect, useRef, useState } from "react";
import { Dialog } from "./Tools";

async function request(method = "GET", body, query = "") {
  const response = await fetch("/api/account" + query, {
    method,
    cache: "no-store",
    keepalive: method === "PUT" && JSON.stringify(body).length < 15000,
    headers: { "X-GymSheet": "1", "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw response.status;
  return response.status === 204 ? null : response.json();
}

// One writer per tab. A revision mismatch stops writes until the user resolves it.
export function useJournal(load, empty) {
  const [data, setData] = useState(load),
    [account, setAccount] = useState(null),
    [status, setStatus] = useState(""),
    [problem, setProblem] = useState("");
  const state = useRef({}).current;
  function save(next) {
    setData(next);
    if (!state.user) {
      try {
        localStorage.setItem("gym-sheet-v1", JSON.stringify(next));
        setStatus("");
      } catch {
        setStatus("Unsaved changes");
      }
      return;
    }
    state.pending = next;
    setStatus("Saving…");
    clearTimeout(state.delay);
    state.delay = setTimeout(sync, 350);
  }
  async function sync() {
    if (state.busy || state.blocked) return;
    state.busy = true;
    try {
      if (state.pending) {
        const data = state.pending;
        const result = await request("PUT", {
          user: state.user,
          revision: state.revision,
          data,
        });
        state.revision = result.revision;
        if (state.pending === data) delete state.pending;
        setStatus(state.pending ? "Saving…" : "Synced");
      } else {
        const result = await request(
          "GET",
          undefined,
          state.user ? "?user=" + state.user + "&rev=" + state.revision : "",
        );
        if (result === null) {
          if (!state.pending) setStatus("Synced");
          return;
        }
        if (state.user && result.user !== state.user) {
          location.reload();
          return;
        }
        if (state.pending) return;
        state.checked = true;
        setAccount(result);
        if (result.user) {
          const first = !state.user;
          state.user = result.user;
          state.revision = result.revision;
          setData(result.data || empty());
          setStatus("Synced");
          if (first && sessionStorage.getItem("gym-import")) {
            sessionStorage.removeItem("gym-import");
            const guest = load();
            if (Object.keys(guest.logs).length || guest.templates) {
              if (
                confirm(
                  "Copy your guest logs into " +
                    result.email +
                    "? Existing cloud dates take priority. Guest records will remain on this browser.",
                )
              ) {
                const cloud = result.data;
                save(
                  cloud
                    ? {
                        ...cloud,
                        logs: { ...guest.logs, ...cloud.logs },
                        templates: { ...guest.templates, ...cloud.templates },
                      }
                    : guest,
                );
              }
            }
          }
        }
      }
    } catch (code) {
      if (code === 400 || code === 413) {
        state.blocked = true;
        setStatus("Sync paused");
        setProblem(
          "This journal is invalid or exceeds 3 MB. Export it before reloading.",
        );
      } else if (code === 409) {
        state.blocked = true;
        setProblem(
          "Another device saved changes. Export a backup in Settings before loading the latest version.",
        );
      } else if (code === 401 || code === 403) {
        location.reload();
      } else if (state.user) setStatus("Sync failed · retrying");
      else setAccount({ unavailable: true });
    } finally {
      state.busy = false;
      if (state.pending && !state.blocked) {
        clearTimeout(state.delay);
        state.delay = setTimeout(sync, 2000);
      }
    }
  }
  useEffect(() => {
    sync();
    const refresh = () => {
      if (!document.hidden || state.pending) sync();
    };
    const interval = setInterval(() => {
      if (state.user || !state.checked) refresh();
    }, 12000);
    const warn = (e) => {
      if (state.pending) {
        e.preventDefault();
        e.returnValue = true;
      }
    };
    window.addEventListener("beforeunload", warn);
    const onLogout = (e) => {
      if (e.key === "gym-out" && state.user) {
        delete state.pending;
        location.reload();
      }
    };
    window.addEventListener("storage", onLogout);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("storage", onLogout);
      clearInterval(interval);
      window.removeEventListener("beforeunload", warn);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  async function resolve(overwrite) {
    if (!overwrite) {
      delete state.pending;
      location.reload();
      return;
    }
    if (
      !confirm(
        "Replace the cloud journal with this tab’s copy? Changes from other devices will be lost.",
      )
    )
      return;
    try {
      const latest = await request();
      if (latest.user !== state.user) return location.reload();
      state.revision = latest.revision;
      state.blocked = false;
      setProblem("");
      sync();
    } catch {
      alert("Unable to connect. Please try again.");
    }
  }
  async function logout() {
    if (state.pending)
      return alert(
        "Wait for sync or resolve pending edits before signing out.",
      );
    try {
      await request("DELETE");
      localStorage.setItem("gym-out", Date.now().toString());
      location.reload();
    } catch {
      alert("Unable to sign out. Check your connection and retry.");
    }
  }
  return { data, save, account, status, problem, resolve, logout };
}

export function Account({ account, status, logout }) {
  const [open, setOpen] = useState(false),
    [error, setError] = useState("");
  const target = useRef();
  useEffect(() => {
    if (!open || !account?.clientId) return;
    const render = () => {
      if (!target.current) return;
      const sdk = window.google.accounts.id;
      sdk.initialize({
        client_id: account.clientId,
        auto_select: false,
        callback: async ({ credential }) => {
          try {
            await request("POST", { credential });
            sessionStorage.setItem("gym-import", "1");
            location.reload();
          } catch {
            setError("Sign-in failed. Try again.");
          }
        },
      });
      sdk.renderButton(target.current, { size: "large", theme: "outline" });
    };
    if (window.google?.accounts?.id) {
      render();
      return;
    }
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.onload = render;
    script.onerror = () => setError("Unable to load Google sign-in.");
    document.head.append(script);
    return () => script.remove();
  }, [open, account?.clientId]);
  return (
    <>
      <button
        className="account"
        title={account?.user ? status : "Sign in with Google"}
        aria-label={account?.user ? "Account" : "Sign in"}
        onClick={() => setOpen(true)}
      >
        {account?.user ? (
          <>
            <b className="avatar" data-synced={status === "Synced"}>
              {account.email?.[0]?.toUpperCase() || "G"}
            </b>
            <span>{status}</span>
          </>
        ) : (
          <>
            <img src="/google.svg" alt="" width="21" height="21" />
            <span>Sign in</span>
          </>
        )}
      </button>
      {open && (
        <Dialog
          title={account?.user ? "Your account" : "Sync your workouts"}
          close={() => setOpen(false)}
        >
          {account?.user ? (
            <>
              <p>
                {account.email} · {status}
              </p>
              <p>
                Signed-in workouts save to your account. Guest logs stay
                separate on this device.
              </p>
              <button className="accent" onClick={logout}>
                Sign out
              </button>
            </>
          ) : (
            <>
              <p>
                Sign in with Google to sync workouts across devices. You can
                keep using GymSheet as a guest on this browser.
              </p>
              {account?.clientId ? (
                <div ref={target} />
              ) : (
                <p>
                  {!account
                    ? "Connecting…"
                    : account.unavailable
                      ? "Service unavailable. Try again later."
                      : "Google sign-in is awaiting setup."}
                </p>
              )}
              {error && <p role="alert">{error}</p>}
            </>
          )}
        </Dialog>
      )}
    </>
  );
}
