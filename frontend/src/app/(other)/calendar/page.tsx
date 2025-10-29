import SVG from "@/components/SVG";

export default function Calendar() {
  return (
    <div className="px-4 text-left h-full grid relative items-center justify-items-center">
      <div className="flex flex-col items-center px-6 text-center">
        <div className="mx-auto h-24 w-24 mb-6">
          <SVG icon={"calendar"} className={"stroke-neutral-500"} />
        </div>
        <h3 className="mb-2 text-lg font-semibold">
          Calendar Feature WIP
        </h3>
        <p className="mb-6 text-md max-w-md opacity-50">
          #TODO: Work on Calendar feature.
        </p>
      </div>
    </div>
  );
}
