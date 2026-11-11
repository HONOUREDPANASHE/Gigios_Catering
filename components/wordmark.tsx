export function CheckerStrip() {
  return (
    <div className="flex h-3 w-full" aria-hidden="true">
      {Array.from({ length: 80 }, (_, index) => (
        <span
          key={index}
          className={index % 2 === 0 ? "h-full flex-1 bg-rosso" : "h-full flex-1 bg-white"}
        />
      ))}
    </div>
  );
}

export function Wordmark() {
  return (
    <div className="flex items-center gap-3">
      <div>
        <p className="font-wordmark text-[1.9rem] leading-none font-semibold text-rosso lowercase">
          gigio&apos;s
        </p>
        <p className="mt-1 text-[0.62rem] font-bold tracking-[0.22em] text-rosso uppercase">
          Since 1968
        </p>
      </div>
      <div className="grid grid-cols-6 grid-rows-2" aria-hidden="true">
        {Array.from({ length: 12 }, (_, index) => {
          const column = index % 6;
          const row = Math.floor(index / 6);
          const filled = (column + row) % 2 === 0;
          return (
            <span
              key={index}
              className={filled ? "h-3.5 w-3.5 bg-rosso" : "h-3.5 w-3.5 bg-white"}
            />
          );
        })}
      </div>
    </div>
  );
}
