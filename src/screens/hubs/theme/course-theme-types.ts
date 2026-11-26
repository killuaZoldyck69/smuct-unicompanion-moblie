import type { ComponentProps } from "react";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";

export type CourseGeometryMotif =
  | "grid-terminal"      // CS/Software/Tech: subtle brackets, code nodes, dots
  | "circles-formula"    // Math/Stats: concentric arcs, geometric node rings
  | "circuits-waves"     // Engineering/Physics: wave lines, schematic pulse nodes
  | "growth-charts"      // Business/Economics: ascending subtle bars, geometric angles
  | "creative-organic"   // Arts/Design/Architecture: playful organic blobs, soft diagonal curves
  | "academic-book";     // Humanities/General/Fallback: academic laurel contour, page curves

export type CourseVisualThemeIcon =
  | {
      iconFamily?: "Feather";
      iconName: ComponentProps<typeof Feather>["name"];
    }
  | {
      iconFamily: "MaterialCommunityIcons";
      iconName: ComponentProps<typeof MaterialCommunityIcons>["name"];
    };

export type CourseVisualTheme = {
  category: string;
  paletteName: string;
  bg: string;
  cardBorderColor: string;
  accent: string;
  accentSoft: string;
  squircleBg: string;
  textPrimary: string;
  textSecondary: string;
  tagBg: string;
  tagText: string;
  codeBadgeBg: string;
  codeBadgeText: string;
  caughtUpBg: string;
  caughtUpText: string;
  motif: CourseGeometryMotif;
  colorIndex: number;
} & CourseVisualThemeIcon;
