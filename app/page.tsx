"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  CheckCircle,
  Code,
  Copy,
  FileText,
  History,
  Loader2,
  Mic,
  Play,
  Sparkles,
  StopCircle,
  Volume2,
  Zap
} from "lucide-react";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { useSpeechRecognition, useSpeechSynthesis } from "react-speech-kit";

// Dynamically import Monaco Editor to avoid SSR issues
const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center h-96 bg-gray-800 rounded-lg border-2 border-dashed border-gray-700">
      <div className="text-center text-gray-400">
        <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-blue-400" />
        <p>Loading Monaco Editor...</p>
      </div>
    </div>
  ),
});

interface Generation {
  id: string;
  prompt: string;
  code: string;
  timestamp: Date;
}

const examplePrompts = [
  "Create a timer function block that counts down from 10 seconds",
  "Generate a motor control function with start, stop, and emergency stop inputs",
  "Write a PID controller for temperature regulation",
  "Create a traffic light sequence controller with 3 states",
  "Generate a conveyor belt control system with sensors",
  "Write a safety interlock function for industrial equipment",
];

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [generatedCode, setGeneratedCode] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const [validationStatus, setValidationStatus] = useState<
    "idle" | "valid" | "invalid"
  >("idle");
  const [generations, setGenerations] = useState<Generation[]>([]);
  const [copySuccess, setCopySuccess] = useState(false);

  // voice synthesis + recognition
  const { speak, speaking, cancel } = useSpeechSynthesis();
  const { listen, listening, stop } = useSpeechRecognition({
    onResult: (result: string) => setPrompt(result),
  });

  // Load generations from localStorage
  useEffect(() => {
    const saved = localStorage.getItem("iec-generations");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setGenerations(
          parsed.map((g: any) => ({ ...g, timestamp: new Date(g.timestamp) }))
        );
      } catch (e) {
        console.error("Failed to parse saved generations:", e);
      }
    }
  }, []);

  // Save generations
  useEffect(() => {
    if (generations.length > 0) {
      localStorage.setItem("iec-generations", JSON.stringify(generations));
    }
  }, [generations]);

  const handleGenerate = useCallback(async () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);
    setValidationStatus("idle");

    try {
      await new Promise((resolve) => setTimeout(resolve, 1500));

      const mockCode = `FUNCTION_BLOCK FB_${prompt
        .toLowerCase()
        .replace(/[^a-zA-Z0-9]/g, "_")
        .substring(0, 20)}
VAR_INPUT
    bStart : BOOL := FALSE;
    bStop : BOOL := FALSE;
    bReset : BOOL := FALSE;
END_VAR

VAR_OUTPUT
    bRunning : BOOL := FALSE;
    bError : BOOL := FALSE;
    nStatus : INT := 0;
END_VAR

VAR
    tTimer : TON;
    nStep : INT := 0;
    bInit : BOOL := TRUE;
END_VAR

// Generated code based on prompt: "${prompt}"
IF bInit THEN
    bInit := FALSE;
    nStep := 0;
    bRunning := FALSE;
    bError := FALSE;
    nStatus := 0;
END_IF

CASE nStep OF
    0: // Idle state
        IF bStart AND NOT bStop THEN
            nStep := 10;
            bRunning := TRUE;
            nStatus := 1;
        END_IF

    10: // Running state
        IF bStop OR bError THEN
            nStep := 20;
        END_IF

    20: // Stopping state
        bRunning := FALSE;
        nStatus := 0;
        nStep := 0;

END_CASE

IF bReset THEN
    bError := FALSE;
    nStatus := 0;
    nStep := 0;
    bRunning := FALSE;
END_IF`;

      setGeneratedCode(mockCode);
      const newGeneration: Generation = {
        id: Date.now().toString(),
        prompt: prompt.trim(),
        code: mockCode,
        timestamp: new Date(),
      };
      setGenerations((prev) => [newGeneration, ...prev.slice(0, 9)]);
    } catch {
      setGeneratedCode("// Error: Failed to generate code.");
    } finally {
      setIsGenerating(false);
    }
  }, [prompt]);

  const handleValidate = useCallback(async () => {
    if (!generatedCode.trim()) return;
    setIsValidating(true);

    try {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      const isValid =
        !generatedCode.includes("ERROR") &&
        generatedCode.includes("FUNCTION_BLOCK");
      setValidationStatus(isValid ? "valid" : "invalid");
    } finally {
      setIsValidating(false);
    }
  }, [generatedCode]);

  const handleSimulate = useCallback(async () => {
    if (!generatedCode.trim()) return;
    setIsSimulating(true);

    try {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      alert("Simulation completed successfully!");
    } finally {
      setIsSimulating(false);
    }
  }, [generatedCode]);

  const handleCopyToClipboard = useCallback(async () => {
    if (!generatedCode.trim()) return;
    try {
      await navigator.clipboard.writeText(generatedCode);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch {
      console.error("Copy failed");
    }
  }, [generatedCode]);

  const loadGeneration = (generation: Generation) => {
    setPrompt(generation.prompt);
    setGeneratedCode(generation.code);
    setValidationStatus("idle");
  };

  const useExamplePrompt = (example: string) => setPrompt(example);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 text-gray-100">
      {/* Header */}
      <div className="bg-gray-950 border-b border-gray-800 shadow-md">
        <div className="container mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-purple-700 rounded-lg flex items-center justify-center">
              <Code className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">IEC 61131 Code Generator</h1>
              <p className="text-sm text-blue-400">
                ABB Industrial Automation (Dark Mode)
              </p>
            </div>
          </div>
          <Badge className="bg-gray-800 text-blue-400 border border-blue-500">
            Professional Edition
          </Badge>
        </div>
      </div>

      <div className="container mx-auto px-6 py-8 max-w-7xl">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left column */}
          <div className="space-y-6">
            <Card className="bg-gray-900 border-gray-700 shadow-xl">
              <CardHeader className="bg-gradient-to-r from-blue-600 to-purple-700 text-white rounded-t-lg">
                <CardTitle className="flex items-center space-x-2">
                  <FileText className="w-5 h-5" />
                  <span>Describe Your Function</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6 space-y-4">
                <Textarea
                  placeholder="Type or use mic..."
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  className="min-h-32 bg-gray-800 border-gray-700 text-gray-100"
                  rows={6}
                />

                {/* Voice buttons */}
                <div className="flex gap-3">
                  <Button
                    onClick={listening ? stop : () => listen()}
                    className="flex-1 bg-gray-800 hover:bg-gray-700 text-blue-400"
                  >
                    {listening ? (
                      <>
                        <StopCircle className="w-4 h-4 mr-2" /> Stop Listening
                      </>
                    ) : (
                      <>
                        <Mic className="w-4 h-4 mr-2" /> Speak Prompt
                      </>
                    )}
                  </Button>
                  <Button
                    onClick={() => (speaking ? cancel() : speak({ text: prompt }))}
                    className="flex-1 bg-gray-800 hover:bg-gray-700 text-purple-400"
                  >
                    {speaking ? (
                      <>
                        <StopCircle className="w-4 h-4 mr-2" /> Stop Voice
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-4 h-4 mr-2" /> Read Prompt
                      </>
                    )}
                  </Button>
                </div>

                <Button
                  onClick={handleGenerate}
                  disabled={!prompt.trim() || isGenerating}
                  className="w-full bg-gradient-to-r from-blue-600 to-purple-700 hover:from-blue-700 hover:to-purple-800 text-white py-3"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      Generating Code...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 mr-2" />
                      Generate IEC 61131 Code
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            {/* Example prompts */}
            <Card className="bg-gray-900 border-gray-700 shadow-lg">
              <CardHeader className="border-b border-gray-700">
                <CardTitle className="flex items-center space-x-2 text-blue-400">
                  <Zap className="w-5 h-5" />
                  <span>Example Prompts</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 p-4">
                {examplePrompts.map((ex, i) => (
                  <button
                    key={i}
                    onClick={() => useExamplePrompt(ex)}
                    className="w-full text-left p-3 rounded-lg border border-gray-700 hover:bg-gray-800 transition text-white"
                  >
                    {ex}
                  </button>
                ))}
              </CardContent>
            </Card>

            {/* Recent generations */}
            {generations.length > 0 && (
              <Card className="bg-gray-900 border-gray-700 shadow-lg">
                <CardHeader className="border-b border-gray-700">
                  <CardTitle className="flex items-center space-x-2 text-blue-400">
                    <History className="w-5 h-5" />
                    <span>Recent Generations</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-64">
                    <div className="space-y-2">
                      {generations.map((g) => (
                        <button
                          key={g.id}
                          onClick={() => loadGeneration(g)}
                          className="w-full text-left p-3 rounded-lg border border-gray-700 hover:bg-gray-800 transition"
                        >
                          <p className="text-sm font-medium text-gray-200">
                            {g.prompt}
                          </p>
                          <p className="text-xs text-gray-500">
                            {g.timestamp.toLocaleString()}
                          </p>
                        </button>
                      ))}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right column */}
          <div className="lg:col-span-2">
            <Card className="bg-gray-900 border-gray-700 shadow-xl h-full">
              <CardHeader className="bg-gradient-to-r from-blue-600 to-purple-700 text-white rounded-t-lg">
                <CardTitle className="flex justify-between items-center">
                  <span className="flex items-center space-x-2">
                    <Code className="w-5 h-5" />
                    <span>Generated Structured Text</span>
                  </span>
                  <Badge className="bg-gray-800 text-blue-300">ST</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6 h-[calc(100vh-12rem)]">
                <MonacoEditor
                  height="100%"
                  defaultLanguage="plaintext"
                  value={
                    generatedCode ||
                    "// Generated IEC 61131-3 Structured Text will appear here..."
                  }
                  theme="vs-dark"
                  options={{
                    fontSize: 14,
                    minimap: { enabled: true },
                    scrollBeyondLastLine: false,
                    wordWrap: "on",
                    automaticLayout: true,
                  }}
                />

                {/* Actions */}
                <div className="mt-4 flex justify-between">
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      onClick={handleValidate}
                      disabled={!generatedCode.trim() || isValidating}
                      className="bg-gray-800 border-gray-700 text-blue-400 hover:bg-gray-700"
                    >
                      {isValidating ? (
                        <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      ) : (
                        <CheckCircle className="w-4 h-4 mr-2" />
                      )}
                      Validate
                    </Button>
                    <Button
                      variant="outline"
                      onClick={handleSimulate}
                      disabled={!generatedCode.trim() || isSimulating}
                      className="bg-gray-800 border-gray-700 text-purple-400 hover:bg-gray-700"
                    >
                      {isSimulating ? (
                        <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      ) : (
                        <Play className="w-4 h-4 mr-2" />
                      )}
                      Simulate
                    </Button>
                  </div>
                  <Button
                    variant="outline"
                    onClick={handleCopyToClipboard}
                    disabled={!generatedCode.trim()}
                    className={cn(
                      "bg-gray-800 border-gray-700 text-gray-200 hover:bg-gray-700",
                      copySuccess && "bg-green-900 text-green-400 border-green-700"
                    )}
                  >
                    {copySuccess ? (
                      <>
                        <CheckCircle className="w-4 h-4 mr-2" /> Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 mr-2" /> Copy
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
