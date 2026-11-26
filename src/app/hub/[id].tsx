import { Redirect, useLocalSearchParams } from "expo-router";
import { HubDetail } from "@/screens/hub-detail";

export default function CourseHubScreen() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const hubId = Array.isArray(id) ? (id[0] ?? "") : (id ?? "");

  if (!hubId) {
    return <Redirect href="/(tabs)/hubs" />;
  }

  return <HubDetail hubId={hubId} />;
}
