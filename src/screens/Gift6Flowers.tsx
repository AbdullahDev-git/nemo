import { useEffect } from "react";
import { StageHead } from "../components/StageHead";
import { asset } from "../components/Deco";
import { useStore } from "../state/store";
import NextGift from "../components/NextGift";

export default function Gift6Flowers() {
  const { markGift } = useStore();

  useEffect(() => {
    markGift("flowers");
  }, [markGift]);

  return (
    <div className="stage flower-stage">
      <StageHead
        title="22 Blue Flowers"
        sub="One For Each Year"
      />

      <div className="center-stage">
        <div className="bouquet-wrap">
          <span className="bouquet-shadow" aria-hidden="true" />
          <img
            className="obj bouquet-img"
            src={asset("bouquet")}
            alt="A bouquet of twenty-two blue flowers wrapped in brown paper"
            style={{ width: "100%", display: "block" }}
            draggable={false}
          />
        </div>
      </div>

      <NextGift from="flowers" />
    </div>
  );
}
