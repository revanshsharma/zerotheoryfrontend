// The resource knowledge base for FirstLine.
//
// Every entry below comes from the Beginner-Coding-Resources repository
// (https://github.com/revanshsharma/Beginner-Coding-Resources): either a link
// written in its README.md, resources/README.md or projects/README.md, or a
// file in its examples/ folder. Do not add a link that is not in that repo.
// `source` says where in the repo the link was found, so it can be checked.

export type ResourceKind = "setup" | "documentation" | "tutorial" | "practice" | "example" | "project" | "guide" | "course";

export interface ResourceEntry {
  id: string;
  title: string;
  url: string;
  kind: ResourceKind;
  note: string;
  source: string;
}

const REPO = "https://github.com/revanshsharma/Beginner-Coding-Resources";

export const RESOURCES: readonly ResourceEntry[] = [
  // Setup and tools
  { id: "starter-pack", title: "Beginner Coding Starter Pack", url: REPO, kind: "guide", note: "The full setup guide and beginner glossary, written for Windows.", source: "README.md (top of file)" },
  { id: "vscode", title: "Visual Studio Code", url: "https://code.visualstudio.com/", kind: "setup", note: "A free editor. This is where you will write most of your code.", source: "README.md (Install VS Code)" },
  { id: "vscode-editing", title: "VS Code editing basics", url: "https://code.visualstudio.com/docs/editing/codebasics", kind: "tutorial", note: "A short official walkthrough of the editor.", source: "README.md (Visual walkthrough)" },
  { id: "python-download", title: "Download Python", url: "https://www.python.org/downloads/", kind: "setup", note: "The official Python installer.", source: "README.md (Install Python)" },
  { id: "nodejs", title: "Node.js", url: "https://nodejs.org/", kind: "setup", note: "Lets you run JavaScript outside the browser.", source: "README.md (Install Node.js)" },
  { id: "mingw", title: "MinGW-w64", url: "https://www.mingw-w64.org/", kind: "setup", note: "The compiler for C and C++ programs on Windows.", source: "README.md (Install MinGW)" },
  { id: "git", title: "Git", url: "https://git-scm.com/", kind: "setup", note: "Saves the history of your code.", source: "README.md (Install Git)" },
  { id: "github", title: "GitHub", url: "https://github.com/", kind: "setup", note: "Stores your projects online so you can share them.", source: "README.md (Install Git and choose how to use GitHub)" },
  { id: "github-desktop", title: "GitHub Desktop", url: "https://desktop.github.com/", kind: "setup", note: "A visual app for GitHub, if you find the terminal hard at first.", source: "README.md (Install Git and choose how to use GitHub)" },
  { id: "github-new-repo", title: "Create a new GitHub repository", url: "https://github.com/new", kind: "setup", note: "Make an empty home for one of your projects.", source: "README.md (Put a project on GitHub)" },

  // Documentation and references
  { id: "python-docs", title: "Python documentation", url: "https://docs.python.org/3/", kind: "documentation", note: "The official language reference and tutorials.", source: "resources/README.md (Official documentation)" },
  { id: "mdn", title: "MDN Web Docs", url: "https://developer.mozilla.org/", kind: "documentation", note: "The standard reference for HTML, CSS and JavaScript.", source: "resources/README.md (Official documentation)" },
  { id: "cppreference", title: "C and C++ reference", url: "https://en.cppreference.com/w/", kind: "documentation", note: "The language reference for C and C++.", source: "resources/README.md (Official documentation)" },
  { id: "git-docs", title: "Git documentation", url: "https://git-scm.com/doc", kind: "documentation", note: "The reference for Git commands.", source: "resources/README.md (Official documentation)" },
  { id: "github-docs", title: "GitHub Docs", url: "https://docs.github.com/", kind: "documentation", note: "Repositories, sign-in and collaboration help.", source: "resources/README.md (Official documentation)" },
  { id: "vscode-docs", title: "VS Code documentation", url: "https://code.visualstudio.com/docs", kind: "documentation", note: "Editor features and setup.", source: "resources/README.md (Official documentation)" },
  { id: "github-hello", title: "GitHub Hello World tutorial", url: "https://docs.github.com/en/get-started/start-your-journey/hello-world", kind: "tutorial", note: "A first repository, step by step.", source: "README.md (Put a project on GitHub)" },

  // Example programs in the repo
  { id: "example-python", title: "hello.py example", url: `${REPO}/blob/main/examples/hello.py`, kind: "example", note: "A three-line Python program that asks for your name.", source: "examples/hello.py" },
  { id: "example-javascript", title: "hello.js example", url: `${REPO}/blob/main/examples/hello.js`, kind: "example", note: "A short JavaScript program that prints a greeting.", source: "examples/hello.js" },
  { id: "example-html", title: "index.html example", url: `${REPO}/blob/main/examples/index.html`, kind: "example", note: "A complete first webpage with a little CSS.", source: "examples/index.html" },
  { id: "example-cpp", title: "hello.cpp example", url: `${REPO}/blob/main/examples/hello.cpp`, kind: "example", note: "A short C++ program that asks for your name.", source: "examples/hello.cpp" },

  // Project ideas and guides in the repo
  { id: "projects", title: "Beginner project ideas", url: `${REPO}/blob/main/projects/README.md`, kind: "project", note: "Six small projects, each with a first version to aim for.", source: "projects/README.md" },
  { id: "extra-resources", title: "Extra resources and cheat sheets", url: `${REPO}/blob/main/resources/README.md`, kind: "guide", note: "Official documentation links and study habits.", source: "resources/README.md" },

  // Learning platforms and practice
  { id: "gfg", title: "GeeksforGeeks", url: "https://www.geeksforgeeks.org/", kind: "tutorial", note: "Programming explanations with examples.", source: "README.md (Useful learning sites)" },
  { id: "w3schools", title: "W3Schools", url: "https://www.w3schools.com/", kind: "tutorial", note: "Beginner-friendly web tutorials.", source: "README.md (Useful learning sites)" },
  { id: "ms-learn", title: "Microsoft Learn", url: "https://learn.microsoft.com/", kind: "course", note: "Free official courses from Microsoft. Search it for the language you choose.", source: "README.md (Useful learning sites)" },
  { id: "leetcode", title: "LeetCode", url: "https://leetcode.com/", kind: "practice", note: "Coding practice problems. Best once the basics feel easy.", source: "README.md (Useful learning sites)" },
  { id: "google-skills", title: "Google Skills", url: "https://www.skills.google/", kind: "course", note: "Google courses and badges.", source: "README.md (Useful learning sites)" },
  { id: "replit", title: "Replit", url: "https://replit.com/", kind: "practice", note: "Write and run small projects in the browser.", source: "README.md (Useful learning sites)" },
];

export function getResource(id: string): ResourceEntry | undefined {
  return RESOURCES.find((entry) => entry.id === id);
}

/** Looks up several ids and keeps only the ones that exist, in the order given. */
export function resolveResources(ids: readonly string[]): ResourceEntry[] {
  return ids.map(getResource).filter((entry): entry is ResourceEntry => entry !== undefined);
}
