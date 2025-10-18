import { useState } from "react";

interface ReadMoreProps {
  id: string;
  text: string;
  wordLimit?: number;
}

export const ReadMore = ({ id, text, wordLimit = 48 }: ReadMoreProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  // need to normalise /n now that we are pulling from API
  const normalized = text.replace(/\\n/g, "\n");
  const splitText = normalized.split(" ");
  const exceedLimit = splitText.length > wordLimit;
  const beginText = exceedLimit
    ? splitText.slice(0, wordLimit - 1).join(" ")
    : text;
  const endText = " " + splitText.slice(wordLimit - 1).join(" ");

  const handleKeyboard = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.code === "Space" || e.code === "Enter") {
      setIsExpanded(!isExpanded);
    }
  };

  return (
    <p id={id} className="whitespace-pre-wrap">
      {beginText}
      {exceedLimit && (
        <>
          {!isExpanded && <span>... </span>}
          <span
            className={`${!isExpanded && "hidden"}`}
            aria-hidden={!isExpanded}
          >
            {endText}
          </span>
          <span
            className="text-accent ml-2 cursor-pointer"
            role="button"
            tabIndex={0}
            aria-expanded={isExpanded}
            aria-controls={id}
            onKeyDown={handleKeyboard}
            onClick={() => setIsExpanded(!isExpanded)}
          >
            {isExpanded ? "show less" : "show more"}
          </span>
        </>
      )}
    </p>
  );
};
