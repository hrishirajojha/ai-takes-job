const TOWERS = [[-2, 5, 34, "#FFEC27"], [1, 6.5, 22, "#29ADFF"], [23.5, 6, 30, "#FFEC27"], [31, 7.5, 41, "#29ADFF"], [39.5, 7, 46, "#FFEC27"], [47.5, 5, 27, "#FFA300"], [54, 8, 36, "#29ADFF"], [63.5, 6, 23, "#FFEC27"], [93, 6.5, 32, "#FFA300"]];
const STARS = [[5, 4, 4], [15, 20, 3], [27, 7, 4], [37, 23, 3], [50, 4, 4], [55, 17, 3], [63, 25, 3], [85, 5, 4], [90, 20, 3], [95, 11, 4], [34, 36, 3], [65, 39, 3], [88, 34, 3], [4, 41, 3]];

export const Sky = () => (
  <>
    <div className="absolute inset-x-0 top-0 h-[27%] bg-black" />
    <div className="absolute inset-x-0 top-[27%] h-[8px] dither-a" />
    <div className="absolute inset-x-0 top-[calc(27%+8px)] h-[calc(23%-8px)] bg-[#1D2B53]" />
    <div className="absolute inset-x-0 top-[50%] h-[8px] dither-b" />
    <div className="absolute inset-x-0 top-[calc(50%+8px)] h-[calc(14%-8px)] bg-[#7E2553]" />
    <div className="absolute inset-x-0 top-[64%] h-[8px] dither-c" />
    <div className="absolute inset-x-0 top-[calc(64%+8px)] h-[calc(20%-8px)] bg-[#FF004D]" />
    {STARS.map(([x, y, z], i) => (
      <div key={i} className="absolute bg-[#FFF1E8]" style={{ left: `${x}%`, top: `${y}%`, width: z, height: z }} />
    ))}
    {TOWERS.map(([x, w, h, lit], i) => (
      <div key={i} className="absolute bg-black px-[8px] pt-[10px]" style={{ left: `${x}%`, width: `${w}%`, height: `${h}%`, bottom: "16%" }}>
        <div className="w-full h-full windows" style={{ backgroundColor: lit }} />
      </div>
    ))}
    <div className="absolute inset-x-0 bottom-0 h-[16%] bg-black border-t-[6px] border-[#AB5236]">
      <div className="absolute inset-0 bricks" />
    </div>
  </>
);
