"use client";

import { Avatar, AvatarFallback } from "@outfitter/parks/components/avatar";
import { Badge } from "@outfitter/parks/components/badge";
import { Button } from "@outfitter/parks/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardLead,
  CardMeta,
  CardTitle,
} from "@outfitter/parks/components/card";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@outfitter/parks/components/dropdown-menu";
import { Input } from "@outfitter/parks/components/input";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@outfitter/parks/components/item";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@outfitter/parks/components/tabs";
import { Textarea } from "@outfitter/parks/components/textarea";
import { BellIcon as BellBold } from "@solar-icons/react/bold/bell";
import { BookmarkIcon as BookmarkBold } from "@solar-icons/react/bold/bookmark";
import { CompassIcon as CompassBold } from "@solar-icons/react/bold/compass";
import { Home2Icon as HomeBold } from "@solar-icons/react/bold/home-2";
import { LetterIcon as LetterBold } from "@solar-icons/react/bold/letter";
import { BellIcon } from "@solar-icons/react/linear/bell";
import { BookmarkIcon } from "@solar-icons/react/linear/bookmark";
import { ChatRoundLineIcon } from "@solar-icons/react/linear/chat-round-line";
import { CompassIcon } from "@solar-icons/react/linear/compass";
import { GalleryIcon } from "@solar-icons/react/linear/gallery";
import { HeartIcon } from "@solar-icons/react/linear/heart";
import { Home2Icon } from "@solar-icons/react/linear/home-2";
import { LetterIcon } from "@solar-icons/react/linear/letter";
import { MapPointIcon } from "@solar-icons/react/linear/map-point";
import { RepeatIcon } from "@solar-icons/react/linear/repeat";
import { ShareIcon } from "@solar-icons/react/linear/share";

import { TopBarFrame } from "../../registry/app-shell/top-bar";
import type { AppNavigation } from "../app-sidebar";
import { Viewport } from "../kit";

const navigation = {
  name: "Switchback",
  mark: "S",
  items: [
    { id: "home", label: "Home", icon: Home2Icon, solid: HomeBold },
    { id: "explore", label: "Explore", icon: CompassIcon, solid: CompassBold },
    {
      id: "notifications",
      label: "Notifications",
      icon: BellIcon,
      solid: BellBold,
      count: 4,
    },
    {
      id: "messages",
      label: "Messages",
      icon: LetterIcon,
      solid: LetterBold,
      dot: true,
    },
    { id: "saved", label: "Saved", icon: BookmarkIcon, solid: BookmarkBold },
  ],
  account: "Ynes Mexia",
} satisfies AppNavigation;

type Post = {
  name: string;
  handle: string;
  initials: string;
  time: string;
  body: string;
  place?: string;
  tags?: string[];
  likes: number;
  replies: number;
  reposts: number;
  following?: boolean;
};

const posts: Post[] = [
  {
    name: "John Muir",
    handle: "@muir",
    following: true,
    initials: "JM",
    time: "12m",
    body: "Climbed above Tenaya Lake before dawn. The granite holds the cold all night and gives it back as the light comes up. Nobody else on the dome for an hour.",
    place: "Yosemite",
    tags: ["sunrise", "granite"],
    likes: 214,
    replies: 18,
    reposts: 9,
  },
  {
    name: "Mary Kingsley",
    handle: "@kingsley",
    initials: "MK",
    time: "1h",
    body: "Reminder that a wet trail is a trail. The rangers re-opened the lower loop this morning; boots will not survive it, spirits will.",
    likes: 96,
    replies: 7,
    reposts: 3,
  },
  {
    name: "Alexander von Humboldt",
    handle: "@humboldt",
    following: true,
    initials: "AH",
    time: "3h",
    body: "Measured the temperature at every hundred metres on the way up. Same pattern as last year, but the tree line has moved about forty metres higher. Notes in the thread.",
    place: "Rocky Mountain",
    tags: ["field notes"],
    likes: 1820,
    replies: 143,
    reposts: 402,
  },
];

const trending = [
  { topic: "Larch season", posts: "2,140 posts" },
  { topic: "Night sky parks", posts: "980 posts" },
  { topic: "Leave no trace", posts: "612 posts" },
];

const suggested = [
  { name: "Rachel Carson", handle: "@carson", initials: "RC" },
  { name: "Matthew Henson", handle: "@henson", initials: "MH" },
  { name: "Enos Mills", handle: "@mills", initials: "EM" },
];

function count(value: number) {
  return value >= 1000 ? `${(value / 1000).toFixed(1)}k` : String(value);
}

function NewPost() {
  return (
    <Card variant="outline">
      <CardHeader>
        <CardLead>
          <Avatar>
            <AvatarFallback>YM</AvatarFallback>
          </Avatar>
        </CardLead>
        <CardTitle>Share a trail note</CardTitle>
      </CardHeader>
      <CardContent>
        <Textarea
          aria-label="Post"
          placeholder="Where did you walk today?"
          rows={2}
        />
      </CardContent>
      <CardFooter>
        <Button variant="ghost" size="icon-sm" aria-label="Add a photo">
          <GalleryIcon />
        </Button>
        <Button variant="ghost" size="icon-sm" aria-label="Add a place">
          <MapPointIcon />
        </Button>
        <Button size="sm">Post</Button>
      </CardFooter>
    </Card>
  );
}

function PostCard({ post }: { post: Post }) {
  return (
    <Card variant="outline" render={<article />}>
      <CardHeader>
        <CardLead>
          <Avatar>
            <AvatarFallback>{post.initials}</AvatarFallback>
          </Avatar>
        </CardLead>
        <CardTitle>{post.name}</CardTitle>
        <CardDescription>
          {post.handle}
          {post.place ? ` · ${post.place}` : null}
        </CardDescription>
        <CardMeta>{post.time}</CardMeta>
      </CardHeader>
      <CardContent>
        <p>{post.body}</p>
      </CardContent>
      {post.tags ? (
        <CardContent>
          <div className="flex flex-wrap gap-1.5">
            {post.tags.map((tag) => (
              <Badge key={tag} variant="outline">
                #{tag}
              </Badge>
            ))}
          </div>
        </CardContent>
      ) : null}
      <CardFooter>
        <Button variant="ghost" size="sm" aria-label="Reply">
          <ChatRoundLineIcon data-icon="inline-start" />
          {count(post.replies)}
        </Button>
        <Button variant="ghost" size="sm" aria-label="Repost">
          <RepeatIcon data-icon="inline-start" />
          {count(post.reposts)}
        </Button>
        <Button variant="ghost" size="sm" aria-label="Like">
          <HeartIcon data-icon="inline-start" />
          {count(post.likes)}
        </Button>
        <Button variant="ghost" size="icon-sm" aria-label="Share">
          <ShareIcon />
        </Button>
      </CardFooter>
    </Card>
  );
}

function Sidebar() {
  return (
    <aside className="hidden flex-col gap-4 @4xl:flex">
      <Card variant="filled">
        <CardHeader>
          <CardTitle>Trending</CardTitle>
        </CardHeader>
        <ItemGroup variant="list" role="list">
          {trending.map((item) => (
            <Item key={item.topic} size="sm" role="listitem">
              <ItemContent>
                <ItemTitle>{item.topic}</ItemTitle>
                <ItemDescription>{item.posts}</ItemDescription>
              </ItemContent>
            </Item>
          ))}
        </ItemGroup>
      </Card>
      <Card variant="filled">
        <CardHeader>
          <CardTitle>Who to follow</CardTitle>
        </CardHeader>
        <ItemGroup variant="list" role="list">
          {suggested.map((person) => (
            <Item key={person.handle} size="sm" role="listitem">
              <ItemMedia>
                <Avatar size="sm">
                  <AvatarFallback>{person.initials}</AvatarFallback>
                </Avatar>
              </ItemMedia>
              <ItemContent>
                <ItemTitle>{person.name}</ItemTitle>
                <ItemDescription>{person.handle}</ItemDescription>
              </ItemContent>
              <ItemActions>
                <Button variant="secondary" size="sm">
                  Follow
                </Button>
              </ItemActions>
            </Item>
          ))}
        </ItemGroup>
      </Card>
      <p className="text-muted-foreground text-xs">
        Switchback · Terms · Privacy
      </p>
    </aside>
  );
}

/** A social feed: a composer, posts with reactions, and a trending rail. */
export function FeedExample() {
  return (
    <Viewport>
      <TopBarFrame
        navigation={navigation}
        place="home"
        search={
          <Input
            aria-label="Search posts"
            placeholder="Search"
            className="w-28"
          />
        }
        actions={
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Ynes Mexia account"
                />
              }
            >
              <Avatar size="sm">
                <AvatarFallback>YM</AvatarFallback>
              </Avatar>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem render={<a href="#profile" />}>
                Profile
              </DropdownMenuItem>
              <DropdownMenuItem render={<a href="#preferences" />}>
                Preferences
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        }
      >
        <div className="mx-auto grid max-w-5xl gap-6 px-4 py-6 @4xl:grid-cols-[1fr_--spacing(72)]">
          <div className="flex min-w-0 flex-col gap-4">
            <NewPost />
            <Tabs defaultValue="for-you">
              <TabsList>
                <TabsTrigger value="for-you">For you</TabsTrigger>
                <TabsTrigger value="following">Following</TabsTrigger>
              </TabsList>
              <TabsContent value="for-you">
                <div className="flex flex-col gap-4">
                  {posts.map((post) => (
                    <PostCard key={post.handle} post={post} />
                  ))}
                </div>
              </TabsContent>
              <TabsContent value="following">
                <div className="flex flex-col gap-4">
                  {posts
                    .filter((post) => post.following)
                    .map((post) => (
                      <PostCard key={post.handle} post={post} />
                    ))}
                </div>
              </TabsContent>
            </Tabs>
          </div>
          <Sidebar />
        </div>
      </TopBarFrame>
    </Viewport>
  );
}
