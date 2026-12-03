
let balance = 0;

const tg = window.Telegram?.WebApp;

if (tg) {
  tg.ready();
  tg.expand();
}

function watchAd() {
  document.getElementById("adStatus").innerText =
    "Demo: Real ad network is not connected yet.";

  alert("AdCash: Advertisement service coming soon!");
}

function withdraw() {
  const amount = Number(
    document.getElementById("amount").value
  );

  const status = document.getElementById("status");

  if (!amount || amount < 50) {
    status.innerText = "Minimum withdrawal is ₹50.";
    return;
  }

  if (amount > balance) {
    status.innerText = "Insufficient balance.";
    return;
  }

  status.innerText =
    "Demo only: Withdrawal service is not connected.";
}

document.getElementById("balance").innerText =
  balance.toFixed(2);
