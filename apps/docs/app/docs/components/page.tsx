import { Article } from "../../../article";
import { catalog } from "../../../catalog";
import { pageMeta } from "../../../meta";
export const metadata = pageMeta(
  "Components · oyn",
  "Browse working Ceramic controls and their integration examples.",
  "/docs/components/",
);
export default function Components() {
  return (
    <Article>
      <h1>Components</h1>
      <ul className="component-list">
        {catalog.getPages().map((page) => (
          <li
            key={page.url}
            className="component-entry"
          >
            <a
              className="component-link"
              href={page.url + "/"}
            >
              {page.data.title}
            </a>
            <p className="component-description">{page.data.description}</p>
          </li>
        ))}
      </ul>
    </Article>
  );
}
