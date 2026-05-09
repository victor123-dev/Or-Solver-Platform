import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Upload, FileText, CheckCircle, AlertCircle, Sparkles, Brain } from "lucide-react";
import { aiModelingApi } from "@/lib/api";
import { toast } from "sonner";

interface AIModelingPanelProps {
  onModelGenerated: (modelData: string, problemType: string, businessDescription?: string) => void;
}

export function AIModelingPanel({ onModelGenerated }: AIModelingPanelProps) {
  const [inputMode, setInputMode] = useState<"text" | "document">("text");
  const [textDescription, setTextDescription] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [problemType, setProblemType] = useState<string>("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedModel, setGeneratedModel] = useState<any>(null);
  const [viewFormat, setViewFormat] = useState<"json" | "lp" | "mps">("json");
  const [modificationRequest, setModificationRequest] = useState("");
  const [isModifying, setIsModifying] = useState(false);
  const [isValidating, setIsValidating] = useState(false);

  const handleGenerateFromText = async () => {
    if (!textDescription.trim()) {
      toast.error("请输入业务问题描述");
      return;
    }

    setIsGenerating(true);
    try {
      // Use DeerFlow multi-agent endpoint for better quality
      const result = await aiModelingApi.deerflow.generateFromText({
        description: textDescription,
        problem_type: problemType === "auto" ? undefined : problemType,
      });

      setGeneratedModel(result);
      toast.success("模型生成成功！");
    } catch (error: any) {
      console.error("Generation error:", error);
      toast.error(error.response?.data?.detail || "模型生成失败，请重试");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateFromDocument = async () => {
    if (!selectedFile) {
      toast.error("请选择文件");
      return;
    }

    setIsGenerating(true);
    try {
      const result = await aiModelingApi.deerflow.generateFromDocument(
        selectedFile,
        problemType === "auto" ? undefined : problemType
      );

      setGeneratedModel(result);
      toast.success("模型生成成功！");
    } catch (error: any) {
      console.error("Generation error:", error);
      toast.error(error.response?.data?.detail || "文档解析失败，请重试");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const ext = file.name.split(".").pop()?.toLowerCase();
      if (!["pdf", "docx", "md"].includes(ext || "")) {
        toast.error("仅支持 PDF、DOCX、Markdown 格式");
        return;
      }
      setSelectedFile(file);
    }
  };

  const handleValidate = async () => {
    if (!generatedModel) return;

    setIsValidating(true);
    try {
      const result = await aiModelingApi.validate({
        model_data: JSON.stringify(generatedModel.model_json),
        input_format: "json",
      });

      if (result.is_valid) {
        toast.success("模型验证通过！");
      } else {
        toast.error(`发现 ${result.errors.length} 个错误`);
      }

      // Update validation in generated model
      setGeneratedModel({
        ...generatedModel,
        validation: result,
      });
    } catch (error: any) {
      toast.error("验证失败，请重试");
    } finally {
      setIsValidating(false);
    }
  };

  const handleModify = async () => {
    if (!modificationRequest.trim() || !generatedModel) {
      toast.error("请输入修改要求");
      return;
    }

    setIsModifying(true);
    try {
      const result = await aiModelingApi.modify({
        current_model: JSON.stringify(generatedModel.model_json),
        modification_request: modificationRequest,
        input_format: "json",
      });

      setGeneratedModel({
        ...generatedModel,
        model_json: result.modified_model_json,
        model_lp: result.modified_model_lp,
        model_mps: result.modified_model_mps,
        explanation: result.changes_explanation,
      });

      setModificationRequest("");
      toast.success("模型修改成功！");
    } catch (error: any) {
      toast.error("修改失败，请重试");
    } finally {
      setIsModifying(false);
    }
  };

  const handleValidateAndConfirm = async () => {
    if (!generatedModel) return;

    setIsValidating(true);
    try {
      // First validate the model
      const validationResult = await aiModelingApi.validate({
        model_data: JSON.stringify(generatedModel.model_json),
        input_format: "json",
      });

      if (validationResult.is_valid) {
        toast.success("模型验证通过！");
        
        // Then confirm and use the model
        const modelData = JSON.stringify(generatedModel.model_json, null, 2);
        onModelGenerated(modelData, generatedModel.problem_type, textDescription || undefined);
        toast.success("模型已确认，可进入下一步");
      } else {
        toast.error(`发现 ${validationResult.issues.length} 个问题，请修正后重试`);
      }

      // Update validation in generated model
      setGeneratedModel({
        ...generatedModel,
        validation: validationResult,
      });
    } catch (error: any) {
      toast.error("验证失败，请重试");
    } finally {
      setIsValidating(false);
    }
  };

  const handleConfirmModel = () => {
    if (!generatedModel) return;

    const modelData = JSON.stringify(generatedModel.model_json, null, 2);
    onModelGenerated(modelData, generatedModel.problem_type, textDescription || undefined);
    toast.success("模型已确认，进入下一步");
  };

  return (
    <div className="space-y-6">
      {/* Input Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-primary" />
            <CardTitle>AI辅助建模</CardTitle>
          </div>
          <CardDescription>
            请描述需要求解的业务问题，AI会辅助您构建数学模型
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={inputMode} onValueChange={(v) => setInputMode(v as any)}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="text">
                <FileText className="h-4 w-4 mr-2" />
                文本描述
              </TabsTrigger>
              <TabsTrigger value="document">
                <Upload className="h-4 w-4 mr-2" />
                文档上传
              </TabsTrigger>
            </TabsList>

            <TabsContent value="text" className="space-y-4">
              <div className="space-y-2">
                <Label>业务问题描述</Label>
                <Textarea
                    placeholder="描述您的业务问题，例如：

我需要优化生产计划。有3种产品A、B、C，每种产品的利润分别是5元、4元、3元。

生产受到以下限制：
1. 原材料限制：A需要2kg，B需要1kg，C需要1kg，总共有100kg原材料
2. 工时限制：A需要1小时，B需要2小时，C需要1小时，总共有80小时
3. 产品A的产量不能超过30件

目标是最大化总利润。"
                    rows={12}
                    value={textDescription}
                    onChange={(e) => setTextDescription(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !textDescription.trim()) {
                        e.preventDefault();
                        const exampleText = `描述您的业务问题，例如：

我需要优化生产计划。有3种产品A、B、C，每种产品的利润分别是5元、4元、3元。

生产受到以下限制：
1. 原材料限制：A需要2kg，B需要1kg，C需要1kg，总共有100kg原材料
2. 工时限制：A需要1小时，B需要2小时，C需要1小时，总共有80小时
3. 产品A的产量不能超过30件

目标是最大化总利润。`;
                        setTextDescription(exampleText);
                      }
                    }}
                    className="font-mono text-sm"
                  />
              </div>

              <div className="space-y-2">
                <Label>问题类型（可选）</Label>
                <Select value={problemType} onValueChange={setProblemType}>
                  <SelectTrigger>
                    <SelectValue placeholder="自动识别" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="auto">自动识别</SelectItem>
                    <SelectItem value="LP">线性规划 (LP)</SelectItem>
                    <SelectItem value="MIP">混合整数规划 (MIP)</SelectItem>
                    <SelectItem value="IP">整数规划 (IP)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Button
                onClick={handleGenerateFromText}
                disabled={isGenerating || !textDescription.trim()}
                className="w-full"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    AI正在生成模型...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    生成模型
                  </>
                )}
              </Button>
            </TabsContent>

            <TabsContent value="document" className="space-y-4">
              <div className="space-y-2">
                <Label>上传文档</Label>
                <div className="border-2 border-dashed rounded-lg p-8 text-center">
                  <Input
                    type="file"
                    accept=".pdf,.docx,.md"
                    onChange={handleFileChange}
                    className="hidden"
                    id="file-upload"
                  />
                  <label htmlFor="file-upload" className="cursor-pointer">
                    <Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground mb-2">
                      点击上传或拖拽文件到此处
                    </p>
                    <p className="text-xs text-muted-foreground">
                      支持格式：PDF、DOCX、Markdown
                    </p>
                  </label>
                  {selectedFile && (
                    <div className="mt-4">
                      <Badge variant="secondary">{selectedFile.name}</Badge>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label>问题类型（可选）</Label>
                <Select value={problemType} onValueChange={setProblemType}>
                  <SelectTrigger>
                    <SelectValue placeholder="自动识别" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="auto">自动识别</SelectItem>
                    <SelectItem value="LP">线性规划 (LP)</SelectItem>
                    <SelectItem value="MIP">混合整数规划 (MIP)</SelectItem>
                    <SelectItem value="IP">整数规划 (IP)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Button
                onClick={handleGenerateFromDocument}
                disabled={isGenerating || !selectedFile}
                className="w-full"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    AI正在解析文档...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    解析并生成模型
                  </>
                )}
              </Button>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Generated Model Section */}
      {generatedModel && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>生成的模型</CardTitle>
                <CardDescription>
                  {generatedModel.variables_count} 个变量，{generatedModel.constraints_count} 个约束
                </CardDescription>
              </div>
              <Badge variant="outline">{generatedModel.problem_type}</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Explanation */}
            {generatedModel.explanation && (
              <Alert>
                <CheckCircle className="h-4 w-4" />
                <AlertTitle>模型说明</AlertTitle>
                <AlertDescription className="text-sm">
                  {generatedModel.explanation}
                </AlertDescription>
              </Alert>
            )}

            {/* Model View */}
            <Tabs value={viewFormat} onValueChange={(v) => setViewFormat(v as any)}>
              <TabsList>
                <TabsTrigger value="json">JSON格式</TabsTrigger>
                <TabsTrigger value="lp">LP格式</TabsTrigger>
                <TabsTrigger value="mps">MPS格式</TabsTrigger>
              </TabsList>

              <TabsContent value="json">
                <pre className="bg-muted p-4 rounded-lg overflow-auto max-h-96 text-xs">
                  {JSON.stringify(generatedModel.model_json, null, 2)}
                </pre>
              </TabsContent>

              <TabsContent value="lp">
                <pre className="bg-muted p-4 rounded-lg overflow-auto max-h-96 text-xs font-mono">
                  {generatedModel.model_lp}
                </pre>
              </TabsContent>

              <TabsContent value="mps">
                <pre className="bg-muted p-4 rounded-lg overflow-auto max-h-96 text-xs font-mono">
                  {generatedModel.model_mps}
                </pre>
              </TabsContent>
            </Tabs>

            {/* Modification */}
            <div className="space-y-2">
              <Label>修改要求（可选）</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="例如：增加一个约束条件，产品B的产量不超过20件"
                  value={modificationRequest}
                  onChange={(e) => setModificationRequest(e.target.value)}
                />
                <Button
                  onClick={handleModify}
                  disabled={isModifying || !modificationRequest.trim()}
                  variant="outline"
                >
                  {isModifying ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    "应用修改"
                  )}
                </Button>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-2">
              <Button
                onClick={handleValidateAndConfirm}
                disabled={isValidating}
                className="flex-1"
              >
                {isValidating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    验证并确认...
                  </>
                ) : (
                  <>
                    <CheckCircle className="mr-2 h-4 w-4" />
                    验证并确认模型
                  </>
                )}
              </Button>
            </div>

            {/* Validation Results */}
            {generatedModel.validation && (
              <Alert variant={generatedModel.validation.is_valid ? "default" : "destructive"}>
                {generatedModel.validation.is_valid ? (
                  <CheckCircle className="h-4 w-4" />
                ) : (
                  <AlertCircle className="h-4 w-4" />
                )}
                <AlertTitle>
                  {generatedModel.validation.is_valid ? "验证通过" : "验证失败"}
                </AlertTitle>
                <AlertDescription>
                  {generatedModel.validation.errors?.length > 0 && (
                    <div className="mt-2">
                      <p className="font-semibold">错误：</p>
                      <ul className="list-disc list-inside">
                        {generatedModel.validation.errors.map((err: string, i: number) => (
                          <li key={i}>{err}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {generatedModel.validation.suggestions?.length > 0 && (
                    <div className="mt-2">
                      <p className="font-semibold">建议：</p>
                      <ul className="list-disc list-inside">
                        {generatedModel.validation.suggestions.map((sug: string, i: number) => (
                          <li key={i}>{sug}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
