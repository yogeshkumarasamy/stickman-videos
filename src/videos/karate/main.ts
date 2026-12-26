import "./style.css";
import { startKarateShort } from "./app";

const canvas = document.getElementById("viewport");
if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error("Missing canvas");
}
void startKarateShort(canvas);
