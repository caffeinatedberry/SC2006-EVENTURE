import { GoogleMapsEmbed } from "@next/third-parties/google";


const getVenueUrl = (venue: string) => {
  const q: string = venue.replace(/ /g, "+");
  const url: string = `https://www.google.com/maps/search/?api=1&query=${q}`;
  return { q, url };
};

const Map = ({ venue = "Universal Studios Singapore" }: { venue: string }) => {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAP_API ?? "";
  const { q, url } = getVenueUrl(venue);
  return (
    <div className="relative">
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="hover:opacity-75 active:opacity-75 transition-opacity duration-150"
      >
        <div className="w-full h-full overflow-clip rounded-2xl bg-border">
          <GoogleMapsEmbed
            apiKey={apiKey}
            width={"100%"}
            height={"199px"}
            mode={"place"}
            zoom={"16"}
            q={q}
            style={"pointer-events:none;"}
          />
        </div>
      </a>
      <p className="mt-2 lg:text-sm not-lg:text-xs opacity-50">
        💡 TIP: You can click on the map above to view it in Google Maps!
      </p>
    </div>
  );
};

export { Map, getVenueUrl };
