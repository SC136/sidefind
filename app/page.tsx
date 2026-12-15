import Directory from "./directory";
import { getAllApps } from "../lib/catalog";

export default function Page() {
  return <Directory apps={getAllApps()} mode="directory" />;
}
