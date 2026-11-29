import { Redirect, useLocalSearchParams } from "expo-router";
import { HubDetail } from "@/screens/hub-detail";

export default function CourseHubScreen() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const rawId = Array.isArray(id) ? id[0] : id;
  const hubId = rawId?.trim() ?? "";

  if (!hubId) {
    return <Redirect href="/(tabs)/hubs" />;
  }

  return <HubDetail hubId={hubId} />;
}
