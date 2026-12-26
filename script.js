let progress = 50;
let startX = 0;
let active = 0;
let isDown = false;

const speedWheel = 0.02;
const speedDrag = -0.1;

const getZindex = (array, index) =>
  array.map((_, i) =>
    index === i ? array.length : array.length - Math.abs(index - i),
  );

const $items = document.querySelectorAll(".carousel-item");
const $cursors = document.querySelectorAll(".cursor");

const displayItems = (item, index, activeIndex) => {
  const zIndex = getZindex([...$items], activeIndex)[index];
  item.style.setProperty("--zIndex", zIndex);
  item.style.setProperty("--active", (index - activeIndex) / $items.length);
};

const animate = () => {
  progress = Math.max(0, Math.min(progress, 100));
  active = Math.floor((progress / 100) * ($items.length - 1));

  $items.forEach((item, index) => displayItems(item, index, active));
};

animate();
const loadNightPhoto = async (item) => {
  const query = item.dataset.query;
  const img = item.querySelector("img");
  if (!query || !img) return;

  const apiUrl =
    "https://commons.wikimedia.org/w/api.php?" +
    new URLSearchParams({
      action: "query",
      generator: "search",
      gsrsearch: `${query} filetype:bitmap`,
      gsrnamespace: "6",
      gsrlimit: "8",
      prop: "imageinfo",
      iiprop: "url|mime",
      iiurlwidth: "800",
      format: "json",
      origin: "*",
    });

  try {
    const res = await fetch(apiUrl);
    if (!res.ok) throw new Error("Network response was not ok");
    const data = await res.json();
    const pages = Object.values(data?.query?.pages || {});

    const validPage = pages.find((page) => {
      const info = page.imageinfo?.[0];
      return (
        info && info.thumburl && /^image\/(jpeg|png|webp)$/.test(info.mime)
      );
    });

    const photoUrl = validPage?.imageinfo?.[0]?.thumburl;
    if (photoUrl) {
      img.addEventListener("load", () => img.classList.add("loaded"), {
        once: true,
      });
      img.src = photoUrl;
    }
  } catch (err) {
    console.warn(`Could not load night photo for "${query}":`, err);
  }
};

$items.forEach(loadNightPhoto);

$items.forEach((item, i) => {
  item.addEventListener("click", () => {
    progress = (i / $items.length) * 100 + 10;
    animate();
  });
});
const getClientX = (e) => {
  if (typeof e.clientX === "number") return e.clientX;
  if (e.touches && e.touches.length > 0) return e.touches[0].clientX;
  return 0;
};

const handleWheel = (e) => {
  const wheelProgress = e.deltaY * speedWheel;
  progress += wheelProgress;
  animate();
};

const handleMouseMove = (e) => {
  if (e.type === "mousemove") {
    $cursors.forEach(($cursor) => {
      $cursor.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
    });
  }
  if (!isDown) return;
  const x = getClientX(e);
  const mouseProgress = (x - startX) * speedDrag;
  progress += mouseProgress;
  startX = x;
  animate();
};

const handleMouseDown = (e) => {
  isDown = true;
  startX = getClientX(e);
};

const handleMouseUp = () => {
  isDown = false;
};

document.addEventListener("wheel", handleWheel, { passive: true });
document.addEventListener("mousedown", handleMouseDown);
document.addEventListener("mousemove", handleMouseMove);
document.addEventListener("mouseup", handleMouseUp);
document.addEventListener("touchstart", handleMouseDown, { passive: true });
document.addEventListener("touchmove", handleMouseMove, { passive: true });
document.addEventListener("touchend", handleMouseUp);
