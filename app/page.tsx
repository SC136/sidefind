import Directory from "./directory";
import streaming from "../catalog/streaming.json";
import libraries from "../catalog/library.json";
import selfHosted from "../catalog/selfhosted.json";
import githubStars from "../catalog/github-stars.json";

const repositories: Record<string, { repo: string; stars: number } | undefined> = githubStars.repos;

export default function Page() {
  const apps = [...libraries, ...streaming, ...selfHosted].map(app => ({ ...app, github: repositories[app.id] }));
  return <Directory apps={apps} />;
}
