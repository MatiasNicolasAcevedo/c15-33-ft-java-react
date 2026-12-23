export const DetailCardPrice = ({ value }) => {
  return (
    <div
      className="
        bg-white
        rounded-xl
        border-[1px]
        border-neutral-200
        overflow-hidden"
    >
      <div className="flex flex-row items-center gap-1 p-4">
        <div className="text-2xl font-semibold">
          $ {value}
        </div>

        <div className="font-light text-neutral-600">
          la noche
        </div>
      </div>
    </div>
  );
}
