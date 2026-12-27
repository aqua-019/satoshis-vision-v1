/** landing/Newest.tsx — what is new: the code, posts if there are any, and the people. A column with nothing in it is not there. */
import * as React from "react";
import { Tag } from "./bits";
import { minute } from "./dates";
import type { Item, Newest as News, Post } from "./feeds";
import * as page from "./names";

const OUT = { target: "_blank", rel: "noopener noreferrer" } as const;

function Entry({ kind, title, detail, href, children }: Item & { children?: React.ReactNode }) {
  const inside = (
    <>
      <span className="h-k">{kind}</span>
      <span className="h-t">{title}</span>
      {detail ? <span className="h-d">{detail}</span> : null}
      {children}
    </>
  );
  return (
    <li>
      {href ? (
        <a className="h-item" href={href} {...OUT}>
          {inside}
        </a>
      ) : (
        <div className="h-item">{inside}</div>
      )}
    </li>
  );
}

const PostOf = ({ post }: { post: Post }) => (
  <li className="h-post">
    <div className="h-who">
      <span className="h-av" aria-hidden="true">
        {post.name[0]}
      </span>
      <div>
        <div className="h-nm">{post.name}</div>
        <a className="h-hd" href={`https://x.com/${post.handle}`} {...OUT}>
          @{post.handle}
        </a>
      </div>
    </div>
    <p>{post.text}</p>
    <div className="h-ft">
      {minute(post.at) ? <time dateTime={post.at}>{minute(post.at)}</time> : null}
      <a href={post.href} {...OUT}>
        View on X
      </a>
    </div>
  </li>
);

export const Newest = React.memo(function Newest({ news }: { news: News | null }) {
  if (!news) return null;
  const { code, milestone, posts, community } = news;
  const coded = code.length > 0 || milestone !== null;
  if (!coded && !posts.length && !community.length) return null;
  return (
    <section className="h-sec" id="newest" aria-labelledby="h-newest">
      <span className="h-eyebrow">{page.updates.name}</span>
      <h2 id="h-newest">Newest from the code and the people writing it</h2>
      <div className="h-cols">
        {coded ? (
          <div className="h-col" data-hm-news="code">
            <h3>
              Codebase <Tag>GitHub, hourly</Tag>
            </h3>
            <ul>
              {code.map((item) => (
                <Entry key={item.kind} {...item} />
              ))}
              {milestone ? (
                <Entry kind={`Milestone · ${milestone.name}`} title={`${milestone.closed} closed, ${milestone.open} open`} detail="" href={milestone.href}>
                  <span className="h-mile">
                    <i style={{ width: `${(milestone.closed / (milestone.closed + milestone.open)) * 100}%` }} />
                  </span>
                </Entry>
              ) : null}
            </ul>
          </div>
        ) : null}
        {posts.length ? (
          <div className="h-col" data-hm-news="posts">
            <h3>On X</h3>
            <ul>
              {posts.map((post) => (
                <PostOf key={post.id} post={post} />
              ))}
            </ul>
          </div>
        ) : null}
        {community.length ? (
          <div className="h-col" data-hm-news="community">
            <h3>
              Community <Tag>Feeds</Tag>
            </h3>
            <ul>
              {community.map((item) => (
                <Entry key={item.kind + item.title} {...item} />
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </section>
  );
});
