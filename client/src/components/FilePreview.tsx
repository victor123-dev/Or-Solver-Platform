import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  FileText,
  FileJson,
  FileCode,
  Download,
  Eye,
  X,
  FileType
} from "lucide-react";

interface FilePreviewProps {
  fileName: string;
  fileContent: string;
  fileType: "json" | "lp" | "mps" | "md" | "html" | "text";
  onClose?: () => void;
}

export function FilePreview({ fileName, fileContent, fileType, onClose }: FilePreviewProps) {
  const [viewMode, setViewMode] = useState<"preview" | "raw">("preview");

  const getFileIcon = () => {
    switch (fileType) {
      case "json":
        return <FileJson className="h-5 w-5" />;
      case "lp":
      case "mps":
        return <FileCode className="h-5 w-5" />;
      case "md":
      case "html":
        return <FileText className="h-5 w-5" />;
      default:
        return <FileType className="h-5 w-5" />;
    }
  };

  const getFileTypeLabel = () => {
    const labels: Record<string, string> = {
      json: "JSON",
      lp: "LP格式",
      mps: "MPS格式",
      md: "Markdown",
      html: "HTML",
      text: "文本",
    };
    return labels[fileType] || "未知";
  };

  const handleDownload = () => {
    const blob = new Blob([fileContent], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const renderPreview = () => {
    switch (fileType) {
      case "json":
        return renderJsonPreview();
      case "lp":
      case "mps":
        return renderCodePreview();
      case "md":
        return renderMarkdownPreview();
      case "html":
        return renderHtmlPreview();
      default:
        return renderTextPreview();
    }
  };

  const renderJsonPreview = () => {
    try {
      const parsed = JSON.parse(fileContent);
      return (
        <div className="space-y-4">
          <div className="bg-muted p-4 rounded-lg">
            <h4 className="font-semibold mb-2">结构化视图</h4>
            <div className="space-y-2">
              {Object.keys(parsed).map((key) => (
                <div key={key} className="flex items-start gap-2">
                  <Badge variant="outline">{key}</Badge>
                  <span className="text-sm text-muted-foreground">
                    {typeof parsed[key] === "object"
                      ? `${Array.isArray(parsed[key]) ? "数组" : "对象"} (${
                          Array.isArray(parsed[key])
                            ? parsed[key].length
                            : Object.keys(parsed[key]).length
                        })`
                      : String(parsed[key])}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <pre className="bg-muted p-4 rounded-lg overflow-auto text-xs font-mono">
            {JSON.stringify(parsed, null, 2)}
          </pre>
        </div>
      );
    } catch (e) {
      return (
        <div className="text-destructive">
          JSON解析失败，请查看原始内容
        </div>
      );
    }
  };

  const renderCodePreview = () => {
    return (
      <pre className="bg-muted p-4 rounded-lg overflow-auto text-xs font-mono whitespace-pre">
        {fileContent}
      </pre>
    );
  };

  const renderMarkdownPreview = () => {
    // Simple markdown rendering (you can use a library like react-markdown for better support)
    const lines = fileContent.split("\n");
    return (
      <div className="prose prose-sm max-w-none">
        {lines.map((line, i) => {
          if (line.startsWith("# ")) {
            return <h1 key={i} className="text-2xl font-bold mt-4 mb-2">{line.slice(2)}</h1>;
          } else if (line.startsWith("## ")) {
            return <h2 key={i} className="text-xl font-bold mt-3 mb-2">{line.slice(3)}</h2>;
          } else if (line.startsWith("### ")) {
            return <h3 key={i} className="text-lg font-semibold mt-2 mb-1">{line.slice(4)}</h3>;
          } else if (line.startsWith("- ")) {
            return <li key={i} className="ml-4">{line.slice(2)}</li>;
          } else if (line.trim() === "") {
            return <br key={i} />;
          } else {
            return <p key={i} className="mb-2">{line}</p>;
          }
        })}
      </div>
    );
  };

  const renderHtmlPreview = () => {
    return (
      <div className="border rounded-lg p-4">
        <iframe
          srcDoc={fileContent}
          className="w-full h-[600px] border-0"
          title="HTML Preview"
          sandbox="allow-same-origin"
        />
      </div>
    );
  };

  const renderTextPreview = () => {
    return (
      <pre className="bg-muted p-4 rounded-lg overflow-auto text-sm whitespace-pre-wrap">
        {fileContent}
      </pre>
    );
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {getFileIcon()}
            <div>
              <CardTitle className="text-lg">{fileName}</CardTitle>
              <CardDescription>
                <Badge variant="secondary">{getFileTypeLabel()}</Badge>
              </CardDescription>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button onClick={handleDownload} variant="outline" size="sm">
              <Download className="h-4 w-4 mr-2" />
              下载
            </Button>
            {onClose && (
              <Button onClick={onClose} variant="ghost" size="sm">
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as any)}>
          <TabsList className="mb-4">
            <TabsTrigger value="preview">
              <Eye className="h-4 w-4 mr-2" />
              预览
            </TabsTrigger>
            <TabsTrigger value="raw">
              <FileText className="h-4 w-4 mr-2" />
              原始内容
            </TabsTrigger>
          </TabsList>

          <TabsContent value="preview">
            <ScrollArea className="h-[600px] w-full">
              {renderPreview()}
            </ScrollArea>
          </TabsContent>

          <TabsContent value="raw">
            <ScrollArea className="h-[600px] w-full">
              <pre className="bg-muted p-4 rounded-lg text-xs font-mono whitespace-pre-wrap">
                {fileContent}
              </pre>
            </ScrollArea>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

// File list component for task details
interface FileListProps {
  files: Array<{
    name: string;
    type: string;
    size?: number;
    url?: string;
  }>;
  onPreview: (file: any) => void;
  onDownload: (file: any) => void;
}

export function FileList({ files, onPreview, onDownload }: FileListProps) {
  const getFileIcon = (type: string) => {
    if (type.includes("json")) return <FileJson className="h-4 w-4" />;
    if (type.includes("lp") || type.includes("mps")) return <FileCode className="h-4 w-4" />;
    if (type.includes("md") || type.includes("html")) return <FileText className="h-4 w-4" />;
    return <FileType className="h-4 w-4" />;
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return "未知";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  if (files.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        暂无文件
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {files.map((file, index) => (
        <div
          key={index}
          className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors"
        >
          <div className="flex items-center gap-3 flex-1">
            {getFileIcon(file.type)}
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">{file.name}</p>
              <p className="text-sm text-muted-foreground">
                {file.type} • {formatFileSize(file.size)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              onClick={() => onPreview(file)}
              variant="outline"
              size="sm"
            >
              <Eye className="h-4 w-4 mr-1" />
              预览
            </Button>
            <Button
              onClick={() => onDownload(file)}
              variant="outline"
              size="sm"
            >
              <Download className="h-4 w-4 mr-1" />
              下载
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}
