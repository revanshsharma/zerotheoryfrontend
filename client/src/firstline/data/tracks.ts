import type { TrackId } from "../lib/types";

// The week-by-week themes behind each roadmap. The roadmap generator in
// lib/roadmap.ts spreads these themes across however many days the learner
// chooses. Resource ids point at data/resources.ts, which is built from the
// Beginner-Coding-Resources repo.

export interface MiniProject {
  id: string;
  name: string;
  skills: string;
  firstVersion: string;
}

export const MINI_PROJECTS: Record<string, MiniProject> = {
  calculator: { id: "calculator", name: "Calculator", skills: "Variables, input, functions", firstVersion: "Add, subtract, multiply and divide two numbers." },
  "guessing-game": { id: "guessing-game", name: "Number guessing game", skills: "Random numbers, loops", firstVersion: "Let the player guess a hidden number." },
  quiz: { id: "quiz", name: "Quiz game", skills: "Conditions, loops, score keeping", firstVersion: "Ask five questions and show the score." },
  "todo-list": { id: "todo-list", name: "To-do list", skills: "Lists, file input and output", firstVersion: "Add, view and remove tasks." },
  "personal-webpage": { id: "personal-webpage", name: "Personal webpage", skills: "HTML, CSS, links", firstVersion: "Create an about page with a project list." },
  "file-organiser": { id: "file-organiser", name: "File organiser", skills: "Paths, folders, error handling", firstVersion: "Move files into folders by extension." },
};

export interface TrackWeek {
  title: string;
  objective: string;
  milestone: string;
  checkpoint: string;
  exercises: string[];
  resourceIds: string[];
  miniProjectId: string | null;
}

export interface TrackContent {
  objectives: string[];
  weeks: TrackWeek[];
}

export const TRACKS: Record<TrackId, TrackContent> = {
  python: {
    objectives: [
      "Run small Python programs on your own computer.",
      "Use decisions, loops, lists and functions to solve small problems.",
      "Save your work with Git and share a project on GitHub.",
    ],
    weeks: [
      {
        title: "Your first program",
        objective: "Set up VS Code and Python, then run and change a short program.",
        milestone: "You run a script you wrote yourself and it prints a message.",
        checkpoint: "Can you change the greeting in hello.py and run it again without help?",
        exercises: ["Run hello.py, then change the greeting text.", "Ask for two numbers and print their sum.", "Print your name and one thing you want to build."],
        resourceIds: ["vscode", "python-download", "example-python", "python-docs"],
        miniProjectId: "calculator",
      },
      {
        title: "Decisions and repeating",
        objective: "Use if statements, loops and simple functions.",
        milestone: "You write a loop that counts and a function that returns a value.",
        checkpoint: "Can you explain what a loop does, in your own words?",
        exercises: ["Print the even numbers from 1 to 20.", "Write a function that returns the bigger of two numbers.", "Keep asking for a guess until it is right."],
        resourceIds: ["python-docs", "gfg", "w3schools"],
        miniProjectId: "guessing-game",
      },
      {
        title: "Lists, text and files",
        objective: "Store many items in a list and save them to a file.",
        milestone: "A program keeps a list and still remembers it after you close it.",
        checkpoint: "Can you read a file and print each line?",
        exercises: ["Store five favourite things in a list and print them.", "Write a note to a text file, then read it back.", "Add an undo for the last item you added."],
        resourceIds: ["python-docs", "gfg"],
        miniProjectId: "todo-list",
      },
      {
        title: "Organise and share",
        objective: "Automate a small job with Python and share your work on GitHub.",
        milestone: "A small project sits in its own folder with a README and a saved commit.",
        checkpoint: "Can someone else run your project from the README alone?",
        exercises: ["Move files into folders by their extension.", "Write a README: what the program does and how to run it.", "Save a commit with a clear message."],
        resourceIds: ["git-docs", "github-hello", "github-new-repo", "projects"],
        miniProjectId: "file-organiser",
      },
    ],
  },
  javascript: {
    objectives: [
      "Build a webpage with HTML and style it with CSS.",
      "Add interaction to a page with JavaScript.",
      "Publish your project on GitHub.",
    ],
    weeks: [
      {
        title: "Your first webpage",
        objective: "Learn how HTML gives a page its structure.",
        milestone: "You make a page with a heading, a paragraph and a list.",
        checkpoint: "Can you name what a heading, a paragraph and a link are for?",
        exercises: ["Open the example page and change the heading.", "Make a personal page with your name and three links.", "Add a list of three things you want to build."],
        resourceIds: ["example-html", "mdn", "w3schools", "vscode"],
        miniProjectId: "personal-webpage",
      },
      {
        title: "Style it with CSS",
        objective: "Change colours, fonts and layout with CSS.",
        milestone: "Your page has its own look and works on a phone screen.",
        checkpoint: "Can you put two boxes side by side with CSS?",
        exercises: ["Change the colours and font of your page.", "Put two columns side by side on a wide screen.", "Make the page readable on a narrow phone screen."],
        resourceIds: ["mdn", "w3schools", "example-html"],
        miniProjectId: null,
      },
      {
        title: "Make it interactive",
        objective: "Use JavaScript to react to a click or a button.",
        milestone: "A button changes something on your page when you press it.",
        checkpoint: "Can you explain what the browser console is for?",
        exercises: ["Print a message to the browser console.", "Make a button that changes some text when pressed.", "Build a quiz that shows a score at the end."],
        resourceIds: ["example-javascript", "nodejs", "mdn"],
        miniProjectId: "quiz",
      },
      {
        title: "Share and keep improving",
        objective: "Put your project on GitHub and improve it in small steps.",
        milestone: "Your project is on GitHub with a README and at least three commits.",
        checkpoint: "Can you make a change, commit it, and explain what changed?",
        exercises: ["Put your page project on GitHub.", "Add one feature, then commit it.", "Write a README that explains the project."],
        resourceIds: ["github-hello", "github-new-repo", "git-docs", "projects"],
        miniProjectId: "todo-list",
      },
    ],
  },
  cpp: {
    objectives: [
      "Compile and run C++ programs.",
      "Use variables, loops, functions and vectors.",
      "Organise and save your work with Git.",
    ],
    weeks: [
      {
        title: "Set up the compiler",
        objective: "Install the compiler, then compile and run a program.",
        milestone: "You compile hello.cpp and see its output.",
        checkpoint: "Can you change the program to ask for a different question?",
        exercises: ["Compile and run hello.cpp.", "Change the greeting and ask for a name.", "Print the result of adding two numbers."],
        resourceIds: ["mingw", "vscode", "example-cpp", "cppreference"],
        miniProjectId: "calculator",
      },
      {
        title: "Variables, loops and functions",
        objective: "Use variables, conditions, loops and functions.",
        milestone: "You write a function and call it from a loop.",
        checkpoint: "Can you explain the difference between a variable and a function?",
        exercises: ["Print the numbers 1 to 10 with a loop.", "Write a function that checks if a number is even.", "Let the player guess a hidden number."],
        resourceIds: ["cppreference", "gfg"],
        miniProjectId: "guessing-game",
      },
      {
        title: "Vectors and strings",
        objective: "Store lists of items with vectors and work with text.",
        milestone: "A program stores a list of scores and prints their average.",
        checkpoint: "Can you add an item to a vector and loop over it?",
        exercises: ["Store scores in a vector and print the average.", "Reverse a word you type in.", "Count the vowels in a sentence."],
        resourceIds: ["cppreference", "gfg"],
        miniProjectId: "todo-list",
      },
      {
        title: "Build and share",
        objective: "Split a program into files and save it on GitHub.",
        milestone: "Your project builds from its README and is saved in a commit.",
        checkpoint: "Can you build your project again after a change?",
        exercises: ["Compile with warnings turned on and fix them.", "Split your code into two files.", "Commit and push your project."],
        resourceIds: ["git-docs", "github-hello", "github-new-repo", "projects"],
        miniProjectId: "file-organiser",
      },
    ],
  },
  csharp: {
    objectives: [
      "Write small C# programs and understand classes at a simple level.",
      "Build a small game or app from start to finish.",
      "Keep your work saved and shareable.",
    ],
    weeks: [
      {
        title: "Set up and say hello",
        objective: "Install the tools and run your first C# program.",
        milestone: "Your first C# program runs and prints a message.",
        checkpoint: "Can you change the message and run it again?",
        exercises: ["Print your name.", "Ask for a number and print its double.", "Print a short line that describes what you want to build."],
        resourceIds: ["vscode", "ms-learn"],
        miniProjectId: "calculator",
      },
      {
        title: "Decisions and loops",
        objective: "Use if statements, loops and methods.",
        milestone: "You write a method that a loop calls several times.",
        checkpoint: "Can you explain what a method is?",
        exercises: ["Print the even numbers from 1 to 20.", "Write a method that returns the bigger of two numbers.", "Keep asking for a guess until it is right."],
        resourceIds: ["ms-learn"],
        miniProjectId: "guessing-game",
      },
      {
        title: "Classes and small objects",
        objective: "Group data and behaviour into a simple class.",
        milestone: "You create a class and make two objects from it.",
        checkpoint: "Can you explain what an object is, with an example from a game?",
        exercises: ["Make a Player class with a name and a score.", "Add a method that increases the score.", "Store several players in a list."],
        resourceIds: ["ms-learn"],
        miniProjectId: "quiz",
      },
      {
        title: "Build something whole",
        objective: "Finish one small project from start to finish.",
        milestone: "A small game or app you can show someone else.",
        checkpoint: "Can you list three things you would improve next?",
        exercises: ["Pick one idea and write three sentences describing it.", "Build the smallest working version.", "Test a normal input, an empty input and an unexpected one."],
        resourceIds: ["projects", "ms-learn"],
        miniProjectId: "todo-list",
      },
    ],
  },
  c: {
    objectives: [
      "Compile and run small C programs.",
      "Understand variables, memory and functions at a simple level.",
      "Keep your code organised and saved.",
    ],
    weeks: [
      {
        title: "Set up the compiler",
        objective: "Install the compiler, then compile and run a program.",
        milestone: "You compile a small C program and see its output.",
        checkpoint: "Can you change the program and compile it again?",
        exercises: ["Print your name.", "Add two numbers you type in.", "Print a line that says what you want to build."],
        resourceIds: ["mingw", "vscode", "cppreference"],
        miniProjectId: "calculator",
      },
      {
        title: "Loops and functions",
        objective: "Use loops and functions to repeat and reuse work.",
        milestone: "You write a function and call it from a loop.",
        checkpoint: "Can you explain what a function returns?",
        exercises: ["Print the numbers 1 to 10 with a loop.", "Write a function that checks if a number is even.", "Let the player guess a hidden number."],
        resourceIds: ["cppreference"],
        miniProjectId: "guessing-game",
      },
      {
        title: "Arrays and text",
        objective: "Store items in arrays and work with text.",
        milestone: "A program stores a few numbers and prints their average.",
        checkpoint: "Can you loop over an array and print each item?",
        exercises: ["Store scores in an array and print the average.", "Reverse a word you type in.", "Count the vowels in a sentence."],
        resourceIds: ["cppreference"],
        miniProjectId: "todo-list",
      },
      {
        title: "Build and share",
        objective: "Split a program into files and save it on GitHub.",
        milestone: "Your project builds from its README and is saved in a commit.",
        checkpoint: "Can you build your project again after a change?",
        exercises: ["Compile with warnings turned on and fix them.", "Split your code into two files.", "Commit your project with a clear message."],
        resourceIds: ["git-docs", "github-hello", "projects"],
        miniProjectId: "file-organiser",
      },
    ],
  },
  sql: {
    objectives: [
      "Understand what a table and a database are.",
      "Ask questions of data with SELECT, filters and groups.",
      "Combine tables to answer a real question.",
    ],
    weeks: [
      {
        title: "Tables and rows",
        objective: "Learn how data is stored in tables.",
        milestone: "You can describe a table with columns and rows in your own words.",
        checkpoint: "Can you name the columns in a table about your favourite films?",
        exercises: ["Sketch a table of five books with three columns.", "Explain what one row means.", "Pick a dataset you care about."],
        resourceIds: ["ms-learn"],
        miniProjectId: null,
      },
      {
        title: "Select and filter",
        objective: "Choose columns and keep only the rows you need.",
        milestone: "You can answer a simple question from one table.",
        checkpoint: "Can you write a query that lists only the rows matching one condition?",
        exercises: ["List every item in one table.", "Show only the rows that match one condition.", "Sort the results by one column."],
        resourceIds: ["ms-learn"],
        miniProjectId: null,
      },
      {
        title: "Group and summarise",
        objective: "Count and total values by group.",
        milestone: "You can produce a summary table of totals by category.",
        checkpoint: "Can you explain what GROUP BY does?",
        exercises: ["Count the rows in each group.", "Find the highest value in each group.", "Write a one-line summary of your results."],
        resourceIds: ["ms-learn"],
        miniProjectId: null,
      },
      {
        title: "Combine tables",
        objective: "Join two tables to answer a question that needs both.",
        milestone: "You can answer a question that uses two linked tables.",
        checkpoint: "Can you say why two tables might share a key column?",
        exercises: ["Link a customers table to an orders table.", "Find customers with no orders.", "Write the question you answered in plain English."],
        resourceIds: ["ms-learn"],
        miniProjectId: "todo-list",
      },
    ],
  },
};
