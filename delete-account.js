"use strict";
const base = "https://keapwtycypvbpgnyvusj.supabase.co";
const key = "sb_publishable_lvtxaqaKHReH-eY8OYFstw_rCY_S-Dr";
const form = document.getElementById("deletion"), fields = document.getElementById("fields"), status = document.getElementById("status");
const email = document.getElementById("email"), password = document.getElementById("password"), confirm = document.getElementById("confirm"), ack = document.getElementById("ack");
let busy = false, finished = false, retryUntil = 0;
function show(message) { status.textContent = message; }
async function post(path, body, token) {
  const headers = {apikey:key, "Content-Type":"application/json"};
  if (token) headers.Authorization = "Bearer " + token;
  const response = await fetch(base + path, {method:"POST", headers, body:JSON.stringify(body), cache:"no-store", credentials:"omit", redirect:"error", referrerPolicy:"no-referrer"});
  let data; try { data = await response.json(); } catch { data = {}; }
  return {response,data};
}
form.addEventListener("submit", async event => {
  event.preventDefault();
  if (busy || finished || !form.reportValidity() || confirm.value !== "DELETE MY ACCOUNT" || !ack.checked) return;
  if (Date.now() < retryUntil) { show("Cleanup may still be running. Wait ten minutes before retrying."); return; }
  if (!window.confirm("Permanently delete your online NoteSpace account and groups you own?")) return;
  busy = true; fields.disabled = true;
  let pw = password.value, token = null, submitted = false;
  password.value = "";
  try {
    show("Verifying your account…");
    const auth = await post("/auth/v1/token?grant_type=password", {email:email.value.trim(),password:pw});
    if (!auth.response.ok || typeof auth.data.access_token !== "string") { show("Sign-in failed. Check your email and password, or contact support."); return; }
    token = auth.data.access_token;
    show("Deleting account. Keep this page open; cleanup may take a few minutes.");
    submitted = true;
    const result = await post("/functions/v1/delete-account", {password:pw,confirm:"DELETE MY ACCOUNT"}, token);
    if (result.response.ok && result.data.deleted === true) { finished = true; form.reset(); show(result.data.jobRecorded === false ? "Your online account was deleted, but the cleanup record could not be confirmed. Contact support if needed." : "Your online NoteSpace account has been deleted."); }
    else if (result.response.status === 202 && result.data.pending === true) { show("Cleanup paused safely. Enter your password again and submit to continue."); }
    else if (result.response.status === 409) { retryUntil = Date.now()+600000; show("Cleanup is already processing. Wait ten minutes before retrying."); }
    else if (result.response.status === 401) { show("Verification failed. Enter your account password again."); }
    else if (result.response.status === 403 || result.response.status === 503) { show("Automatic deletion is unavailable for this account. Contact support below."); }
    else { show("Deletion could not be confirmed. Contact support or retry after ten minutes."); retryUntil = Date.now()+600000; }
  } catch { if (submitted) retryUntil = Date.now()+600000; show(submitted ? "Connection interrupted. Deletion may still be processing. Wait ten minutes or contact support before retrying." : "Could not connect. Check your connection and try again."); }
  finally { pw = null; token = null; busy = false; fields.disabled = finished; }
});
fields.disabled = false; show("Enter your account details to continue.");
