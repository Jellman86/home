// Sample stock for the glasshouse. These records are invented for the demo.
import type { Season } from "./almanac";
export type Bloom = "bell" | "open" | "cup" | "daisy" | "spike" | "none";
export type Plant = {
  name: string;
  latin: string;
  /** Growth habit: height and spread in metres. */
  height: number;
  spread: number;
  stems: number;
  leaves: number;
  leafSize: number;
  leafWidth: number;
  strap?: boolean;
  leafColour: string;
  bloom: Bloom;
  bloomSize: number;
  bloomColours: string[];
  record: { batch: string; stage: string; started: string; bench: string; next: string };
};
type Look = [height: number, spread: number, stems: number, leaves: number, leafSize: number, leafWidth: number, leafColour: string];
const plant = (
  name: string, latin: string, look: Look, bloom: Bloom, bloomSize: number, bloomColours: string[],
  batch: string, stage: string, started: string, bench: string, next: string, strap = false,
): Plant => {
  const [height, spread, stems, leaves, leafSize, leafWidth, leafColour] = look;
  return { name, latin, height, spread, stems, leaves, leafSize, leafWidth, leafColour, strap, bloom, bloomSize, bloomColours, record: { batch, stage, started, bench, next } };
};
export const stock: Record<Season, Plant[]> = {
  winter: [
    plant("Hellebore", "Helleborus × hybridus", [0.24, 0.17, 13, 4, 0.085, 0.4, "#38512f"], "open", 0.034, ["#8d3f5d", "#d9b3bd", "#ece3cf"], "HEL-24-03", "Ready for sale", "Divided 12 March", "Bench A2", "Remove old leaves"),
    plant("Snowdrop", "Galanthus nivalis", [0.15, 0.09, 26, 0, 0.13, 0.09, "#5c7a55"], "bell", 0.018, ["#f7f8f2"], "GAL-26-11", "In flower", "Potted 9 September", "Bench A1", "Sell in the green", true),
    plant("Cyclamen", "Cyclamen coum", [0.12, 0.11, 24, 1, 0.05, 0.95, "#3f5a43"], "cup", 0.019, ["#c8408c", "#e58abb"], "CYC-25-07", "In flower", "Sown 20 July 2025", "Bench A3", "Water from below"),
    plant("Rosemary", "Salvia rosmarinus", [0.33, 0.12, 14, 44, 0.025, 0.14, "#4f6a57"], "spike", 0.006, ["#8a94d4"], "ROS-26-04", "Growing on", "Cuttings 2 May", "Bench B1", "Check for scale insect"),
    plant("Hart's-tongue fern", "Asplenium scolopendrium", [0.25, 0.2, 24, 0, 0.26, 0.17, "#4c7a36"], "none", 0, [], "ASP-25-02", "Growing on", "Potted 14 February", "Bench B2", "Feed in April", true),
  ],
  spring: [
    plant("Tulip", "Tulipa 'Ballerina'", [0.33, 0.1, 9, 0, 0.22, 0.2, "#6b8c5e"], "cup", 0.055, ["#ee7a2c", "#f3a044"], "TUL-25-10", "In flower", "Potted 28 October", "Bench A1", "Deadhead", true),
    plant("Primrose", "Primula vulgaris", [0.12, 0.12, 24, 2, 0.075, 0.42, "#6d9042"], "open", 0.026, ["#f3e58d", "#f7efb9"], "PRI-25-06", "In flower", "Sown 18 June 2025", "Bench A3", "Divide after flowering"),
    plant("Sweet pea", "Lathyrus odoratus", [0.42, 0.12, 12, 12, 0.036, 0.5, "#6f9356"], "open", 0.024, ["#b45a9d", "#e8a6c4", "#6f5bb0"], "LAT-26-01", "Hardening off", "Sown 10 January", "Bench B1", "Pinch out tips"),
    plant("Pasqueflower", "Pulsatilla vulgaris", [0.2, 0.12, 15, 8, 0.045, 0.13, "#7d9a72"], "cup", 0.034, ["#7a55a8", "#9770bd"], "PUL-25-05", "In flower", "Sown 3 May 2025", "Bench A2", "Collect seed in June"),
    plant("Shuttlecock fern", "Matteuccia struthiopteris", [0.36, 0.2, 17, 28, 0.05, 0.22, "#76a040"], "none", 0, [], "MAT-26-02", "Growing on", "Divided 20 February", "Bench B2", "Keep shaded"),
  ],
  summer: [
    plant("Salvia", "Salvia nemorosa 'Caradonna'", [0.38, 0.12, 16, 12, 0.05, 0.3, "#577a48"], "spike", 0.012, ["#5b3fa8", "#7857c4"], "SAL-26-03", "In flower", "Cuttings 11 March", "Bench B1", "Cut back for repeat"),
    plant("Oxeye daisy", "Leucanthemum vulgare", [0.3, 0.13, 16, 9, 0.045, 0.25, "#5f8a45"], "daisy", 0.033, ["#fbfaf3"], "LEU-26-02", "Ready for sale", "Sown 8 February", "Bench A2", "Move to sales bench"),
    plant("Lavender", "Lavandula angustifolia", [0.29, 0.13, 30, 13, 0.036, 0.12, "#83977f"], "spike", 0.009, ["#7d6cc0", "#9a8ad4"], "LAV-25-09", "In flower", "Cuttings 5 September", "Bench A1", "Trim in August"),
    plant("Pelargonium", "Pelargonium × hortorum", [0.24, 0.15, 17, 5, 0.055, 0.98, "#5e8f3e"], "open", 0.027, ["#dd3a33", "#ee6a58"], "PEL-26-01", "Ready for sale", "Cuttings 15 January", "Bench A3", "Feed weekly"),
    plant("Verbena", "Verbena bonariensis", [0.45, 0.13, 13, 6, 0.05, 0.16, "#618452"], "spike", 0.014, ["#9a57b8", "#b67bd0"], "VER-26-02", "Growing on", "Sown 22 February", "Bench B2", "Stake"),
  ],
  autumn: [
    plant("Aster", "Symphyotrichum novi-belgii", [0.3, 0.15, 22, 12, 0.042, 0.2, "#56773f"], "daisy", 0.024, ["#8a6fcf", "#a58be0"], "AST-26-04", "In flower", "Divided 4 April", "Bench A2", "Watch for mildew"),
    plant("Sedum", "Hylotelephium 'Herbstfreude'", [0.25, 0.14, 15, 9, 0.05, 0.6, "#87a37a"], "spike", 0.015, ["#b5495c", "#cc7180"], "SED-26-05", "Ready for sale", "Cuttings 19 May", "Bench A1", "Leave seed heads"),
    plant("Japanese anemone", "Anemone × hybrida", [0.37, 0.14, 13, 6, 0.065, 0.55, "#4d7040"], "open", 0.036, ["#f1c7d6", "#fbf3f3"], "ANE-25-11", "In flower", "Root cuttings 12 November", "Bench B1", "Order labels"),
    plant("Heather", "Calluna vulgaris", [0.21, 0.13, 32, 22, 0.012, 0.3, "#5e7443"], "spike", 0.008, ["#b0488f", "#d183b8"], "CAL-25-08", "In flower", "Cuttings 24 August", "Bench A3", "Use ericaceous mix"),
    plant("Male fern", "Dryopteris filix-mas", [0.34, 0.2, 16, 28, 0.05, 0.22, "#6b8a3a"], "none", 0, [], "DRY-26-02", "Growing on", "Potted 17 February", "Bench B2", "Keep fronds for frost"),
  ],
};
