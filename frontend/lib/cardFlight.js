export function rectFromElement(el) {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x: r.left, y: r.top, width: r.width, height: r.height };
}

export function handSlotRect(playerIndex, cardIndex) {
  return rectFromElement(
    document.querySelector(`[data-hand-slot="${playerIndex}-${cardIndex}"]`)
  );
}

const FLIGHT_MS = 580;

function createFlyer(from, faceDown, card) {
  return `
    <div class="card-flight" style="left:${from.x}px;top:${from.y}px;width:${from.width}px;height:${from.height}px">
      <div class="card-flight__inner">${renderCardHtml(card, faceDown)}</div>
    </div>
  `;
}

function animateFlyer(flyer, to) {
  requestAnimationFrame(() => {
    flyer.classList.add("card-flight--active");
    flyer.style.left = `${to.x}px`;
    flyer.style.top = `${to.y}px`;
    flyer.style.width = `${to.width}px`;
    flyer.style.height = `${to.height}px`;
  });
}

export function flyCard({ from, to, card, faceDown = false }) {
  return new Promise((resolve) => {
    if (!from || !to) {
      resolve();
      return;
    }

    const layer = document.createElement("div");
    layer.className = "card-flight-layer";
    layer.innerHTML = createFlyer(from, faceDown, card);
    document.body.appendChild(layer);

    const flyer = layer.querySelector(".card-flight");
    animateFlyer(flyer, to);

    window.setTimeout(() => {
      layer.remove();
      resolve();
    }, FLIGHT_MS);
  });
}

export function flyCardSwap({ fromA, toA, fromB, toB, faceDown = true }) {
  return new Promise((resolve) => {
    if (!fromA || !toA || !fromB || !toB) {
      resolve();
      return;
    }

    const layer = document.createElement("div");
    layer.className = "card-flight-layer";
    layer.innerHTML = createFlyer(fromA, faceDown, null) + createFlyer(fromB, faceDown, null);
    document.body.appendChild(layer);

    const flyers = layer.querySelectorAll(".card-flight");
    animateFlyer(flyers[0], toA);
    animateFlyer(flyers[1], toB);

    window.setTimeout(() => {
      layer.remove();
      resolve();
    }, FLIGHT_MS);
  });
}

function renderCardHtml(card, faceDown) {
  if (faceDown || !card) {
    return `<div class="card card--face-down card-flight__card"><span class="card__back">?</span></div>`;
  }

  const red = card.suit === "Hearts" || card.suit === "Diamonds";
  const symbols = { Hearts: "♥", Diamonds: "♦", Clubs: "♣", Spades: "♠" };
  const dataRed = red ? ' data-red="true"' : "";
  return `<div class="card card-flight__card"${dataRed}><span class="card__rank">${card.rank}</span><span class="card__suit">${symbols[card.suit] || card.suit}</span></div>`;
}
