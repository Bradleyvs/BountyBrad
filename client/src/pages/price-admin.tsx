import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Package, TrendingDown, Plus, Edit, Trash2, ArrowLeft, Upload, Sheet } from "lucide-react";
import { Link } from "wouter";
import type { Product, FireSale, InsertProduct, InsertFireSale } from "@shared/schema";
import { insertProductSchema, insertFireSaleSchema } from "@shared/schema";

const productFormSchema = insertProductSchema;
const fireSaleFormSchema = insertFireSaleSchema;

export default function PriceAdmin() {
  const { toast } = useToast();
  const [productDialogOpen, setProductDialogOpen] = useState(false);
  const [fireSaleDialogOpen, setFireSaleDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editingFireSale, setEditingFireSale] = useState<(FireSale & { product: Product }) | null>(null);
  const [sheetsDialogOpen, setSheetsDialogOpen] = useState(false);
  const [fireSaleSheetsDialogOpen, setFireSaleSheetsDialogOpen] = useState(false);
  const [spreadsheetId, setSpreadsheetId] = useState("");
  const [sheetRange, setSheetRange] = useState("Sheet1!A:H");

  const { data: products = [], isLoading: productsLoading } = useQuery<Product[]>({
    queryKey: ["/api/products"],
  });

  const { data: fireSales = [], isLoading: fireSalesLoading } = useQuery<(FireSale & { product: Product })[]>({
    queryKey: ["/api/fire-sales"],
  });

  const productForm = useForm<z.infer<typeof productFormSchema>>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      sku: "",
      name: "",
      category: "",
      supplier: "",
      cost_price: 0,
      selling_price: 0,
      stock_quantity: 0,
      description: "",
    },
  });

  const fireSaleForm = useForm({
    defaultValues: {
      product_id: 0,
      supplier: "",
      original_price: 0,
      sale_price: 0,
      discount_percentage: 0,
      stock_available: 0,
      sale_start: new Date().toISOString().slice(0, 16),
      sale_end: new Date().toISOString().slice(0, 16),
      description: "",
      is_active: true,
    },
  });

  const createProductMutation = useMutation({
    mutationFn: async (data: InsertProduct) => {
      const res = await apiRequest("POST", "/api/products", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      toast({ title: "Success", description: "Product created successfully" });
      setProductDialogOpen(false);
      productForm.reset();
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create product", variant: "destructive" });
    },
  });

  const updateProductMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<Product> }) => {
      const res = await apiRequest("PATCH", `/api/products/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      toast({ title: "Success", description: "Product updated successfully" });
      setProductDialogOpen(false);
      setEditingProduct(null);
      productForm.reset();
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update product", variant: "destructive" });
    },
  });

  const deleteProductMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest("DELETE", `/api/products/${id}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      toast({ title: "Success", description: "Product deleted successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to delete product", variant: "destructive" });
    },
  });

  const createFireSaleMutation = useMutation({
    mutationFn: async (data: InsertFireSale) => {
      const res = await apiRequest("POST", "/api/fire-sales", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/fire-sales"] });
      toast({ title: "Success", description: "Fire sale created successfully" });
      setFireSaleDialogOpen(false);
      fireSaleForm.reset();
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create fire sale", variant: "destructive" });
    },
  });

  const updateFireSaleMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<FireSale> }) => {
      const res = await apiRequest("PATCH", `/api/fire-sales/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/fire-sales"] });
      toast({ title: "Success", description: "Fire sale updated successfully" });
      setFireSaleDialogOpen(false);
      setEditingFireSale(null);
      fireSaleForm.reset();
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update fire sale", variant: "destructive" });
    },
  });

  const deleteFireSaleMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest("DELETE", `/api/fire-sales/${id}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/fire-sales"] });
      toast({ title: "Success", description: "Fire sale deleted successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to delete fire sale", variant: "destructive" });
    },
  });

  const uploadProductsMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/products/upload', {
        method: 'POST',
        body: formData,
      });
      if (!res.ok) throw new Error('Upload failed');
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      
      if (data.failed > 0) {
        console.log("Upload errors:", data.errors);
        toast({ 
          title: "Upload Complete with Errors", 
          description: `Success: ${data.success}, Failed: ${data.failed}. Check console for details.`,
          variant: data.success > 0 ? "default" : "destructive"
        });
      } else {
        toast({ 
          title: "Upload Successful", 
          description: `Successfully uploaded ${data.success} product(s)` 
        });
      }
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to upload products", variant: "destructive" });
    },
  });

  const uploadFireSalesMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/fire-sales/upload', {
        method: 'POST',
        body: formData,
      });
      if (!res.ok) throw new Error('Upload failed');
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/fire-sales"] });
      
      if (data.failed > 0) {
        console.log("Upload errors:", data.errors);
        toast({ 
          title: "Upload Complete with Errors", 
          description: `Success: ${data.success}, Failed: ${data.failed}. Check console for details.`,
          variant: data.success > 0 ? "default" : "destructive"
        });
      } else {
        toast({ 
          title: "Upload Successful", 
          description: `Successfully uploaded ${data.success} fire sale(s)` 
        });
      }
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to upload fire sales", variant: "destructive" });
    },
  });

  const importProductsFromSheetsMutation = useMutation({
    mutationFn: async ({ spreadsheetId, range }: { spreadsheetId: string; range?: string }) => {
      const res = await apiRequest("POST", "/api/products/import-sheets", { spreadsheetId, range });
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      setSheetsDialogOpen(false);
      setSpreadsheetId("");
      
      if (data.failed > 0) {
        console.log("Import errors:", data.errors);
        toast({ 
          title: "Import Complete with Errors", 
          description: `Success: ${data.success}, Failed: ${data.failed}. Check console for details.`,
          variant: data.success > 0 ? "default" : "destructive"
        });
      } else {
        toast({ 
          title: "Import Successful", 
          description: `Successfully imported ${data.success} product(s) from Google Sheets` 
        });
      }
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to import products from Google Sheets", variant: "destructive" });
    },
  });

  const importFireSalesFromSheetsMutation = useMutation({
    mutationFn: async ({ spreadsheetId, range }: { spreadsheetId: string; range?: string }) => {
      const res = await apiRequest("POST", "/api/fire-sales/import-sheets", { spreadsheetId, range });
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/fire-sales"] });
      setFireSaleSheetsDialogOpen(false);
      setSpreadsheetId("");
      
      if (data.failed > 0) {
        console.log("Import errors:", data.errors);
        toast({ 
          title: "Import Complete with Errors", 
          description: `Success: ${data.success}, Failed: ${data.failed}. Check console for details.`,
          variant: data.success > 0 ? "default" : "destructive"
        });
      } else {
        toast({ 
          title: "Import Successful", 
          description: `Successfully imported ${data.success} fire sale(s) from Google Sheets` 
        });
      }
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to import fire sales from Google Sheets", variant: "destructive" });
    },
  });

  const handleProductFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      uploadProductsMutation.mutate(file);
      e.target.value = ''; // Reset input
    }
  };

  const handleFireSaleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      uploadFireSalesMutation.mutate(file);
      e.target.value = ''; // Reset input
    }
  };

  const handleEditProduct = (product: Product) => {
    setEditingProduct(product);
    productForm.reset(product);
    setProductDialogOpen(true);
  };

  const handleEditFireSale = (fireSale: FireSale & { product: Product }) => {
    setEditingFireSale(fireSale);
    fireSaleForm.reset({
      product_id: fireSale.product_id,
      supplier: fireSale.supplier,
      original_price: fireSale.original_price,
      sale_price: fireSale.sale_price,
      discount_percentage: fireSale.discount_percentage,
      stock_available: fireSale.stock_available,
      sale_start: new Date(fireSale.sale_start).toISOString().slice(0, 16),
      sale_end: new Date(fireSale.sale_end).toISOString().slice(0, 16),
      description: fireSale.description || "",
      is_active: fireSale.is_active || true,
    });
    setFireSaleDialogOpen(true);
  };

  const onProductSubmit = (data: InsertProduct) => {
    if (editingProduct) {
      updateProductMutation.mutate({ id: editingProduct.id, data });
    } else {
      createProductMutation.mutate(data);
    }
  };

  const onFireSaleSubmit = (data: any) => {
    if (editingFireSale) {
      updateFireSaleMutation.mutate({ id: editingFireSale.id, data });
    } else {
      createFireSaleMutation.mutate(data);
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <Link href="/admin">
        <Button variant="ghost" className="mb-4" data-testid="button-back-to-admin">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Admin Dashboard
        </Button>
      </Link>

      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Price Management</h1>
        <p className="text-muted-foreground">Manage product pricing and fire sales</p>
      </div>

      <Tabs defaultValue="products" className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-6">
          <TabsTrigger value="products" data-testid="tab-products-admin">
            <Package className="h-4 w-4 mr-2" />
            Products ({products.length})
          </TabsTrigger>
          <TabsTrigger value="fire-sales" data-testid="tab-fire-sales-admin">
            <TrendingDown className="h-4 w-4 mr-2" />
            Fire Sales ({fireSales.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="products" className="space-y-4">
          <div className="flex justify-end gap-2">
            <label htmlFor="products-excel-upload">
              <Button asChild data-testid="button-upload-products">
                <span>
                  <Upload className="h-4 w-4 mr-2" />
                  Upload Excel
                </span>
              </Button>
            </label>
            <input
              id="products-excel-upload"
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={handleProductFileUpload}
            />
            <Button 
              onClick={() => setSheetsDialogOpen(true)} 
              variant="outline"
              data-testid="button-import-products-sheets"
            >
              <Sheet className="h-4 w-4 mr-2" />
              Import from Google Sheets
            </Button>
            <Dialog open={productDialogOpen} onOpenChange={(open) => {
              setProductDialogOpen(open);
              if (!open) {
                setEditingProduct(null);
                productForm.reset();
              }
            }}>
              <DialogTrigger asChild>
                <Button data-testid="button-add-product">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Product
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>{editingProduct ? "Edit Product" : "Add New Product"}</DialogTitle>
                </DialogHeader>
                <Form {...productForm}>
                  <form onSubmit={productForm.handleSubmit(onProductSubmit)} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={productForm.control}
                        name="sku"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>SKU *</FormLabel>
                            <FormControl>
                              <Input {...field} data-testid="input-sku" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={productForm.control}
                        name="name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Product Name *</FormLabel>
                            <FormControl>
                              <Input {...field} data-testid="input-product-name" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={productForm.control}
                        name="category"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Category</FormLabel>
                            <FormControl>
                              <Input {...field} value={field.value || ""} data-testid="input-category" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={productForm.control}
                        name="supplier"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Supplier *</FormLabel>
                            <FormControl>
                              <Input {...field} data-testid="input-supplier" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                      <FormField
                        control={productForm.control}
                        name="cost_price"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Cost Price *</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                step="0.01"
                                {...field}
                                onChange={(e) => field.onChange(parseFloat(e.target.value))}
                                data-testid="input-cost-price"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={productForm.control}
                        name="selling_price"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Selling Price *</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                step="0.01"
                                {...field}
                                onChange={(e) => field.onChange(parseFloat(e.target.value))}
                                data-testid="input-selling-price"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={productForm.control}
                        name="stock_quantity"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Stock Quantity</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                {...field}
                                value={field.value || 0}
                                onChange={(e) => field.onChange(parseInt(e.target.value))}
                                data-testid="input-stock-quantity"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <FormField
                      control={productForm.control}
                      name="description"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Description</FormLabel>
                          <FormControl>
                            <Textarea {...field} value={field.value || ""} data-testid="input-description" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="flex justify-end gap-2">
                      <Button type="button" variant="outline" onClick={() => {
                        setProductDialogOpen(false);
                        setEditingProduct(null);
                        productForm.reset();
                      }}>
                        Cancel
                      </Button>
                      <Button type="submit" disabled={createProductMutation.isPending || updateProductMutation.isPending} data-testid="button-save-product">
                        {editingProduct ? "Update Product" : "Create Product"}
                      </Button>
                    </div>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>

          {productsLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <Card key={i} className="animate-pulse">
                  <CardHeader>
                    <div className="h-6 bg-gray-200 rounded w-1/3"></div>
                  </CardHeader>
                </Card>
              ))}
            </div>
          ) : products.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <Package className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground">No products found. Add your first product to get started.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {products.map((product) => (
                <Card key={product.id} data-testid={`card-admin-product-${product.id}`}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-xl">{product.name}</CardTitle>
                        <CardDescription>
                          SKU: {product.sku} • {product.supplier}
                          {product.category && ` • ${product.category}`}
                        </CardDescription>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={() => handleEditProduct(product)} data-testid={`button-edit-product-${product.id}`}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => deleteProductMutation.mutate(product.id)} data-testid={`button-delete-product-${product.id}`}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-4 gap-4">
                      <div>
                        <p className="text-sm text-muted-foreground">Cost Price</p>
                        <p className="text-lg font-bold">R {product.cost_price.toFixed(2)}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Selling Price</p>
                        <p className="text-lg font-bold">R {product.selling_price.toFixed(2)}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Stock</p>
                        <p className="text-lg font-bold">{product.stock_quantity || 0} units</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Markup</p>
                        <p className="text-lg font-bold">
                          {(((product.selling_price - product.cost_price) / product.cost_price) * 100).toFixed(1)}%
                        </p>
                      </div>
                    </div>
                    {product.description && (
                      <p className="mt-4 text-sm text-muted-foreground">{product.description}</p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="fire-sales" className="space-y-4">
          <div className="flex justify-end gap-2">
            <label htmlFor="fire-sales-excel-upload">
              <Button asChild data-testid="button-upload-fire-sales">
                <span>
                  <Upload className="h-4 w-4 mr-2" />
                  Upload Excel
                </span>
              </Button>
            </label>
            <input
              id="fire-sales-excel-upload"
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={handleFireSaleFileUpload}
            />
            <Button 
              onClick={() => setFireSaleSheetsDialogOpen(true)} 
              variant="outline"
              data-testid="button-import-fire-sales-sheets"
            >
              <Sheet className="h-4 w-4 mr-2" />
              Import from Google Sheets
            </Button>
            <Dialog open={fireSaleDialogOpen} onOpenChange={(open) => {
              setFireSaleDialogOpen(open);
              if (!open) {
                setEditingFireSale(null);
                fireSaleForm.reset();
              }
            }}>
              <DialogTrigger asChild>
                <Button data-testid="button-add-fire-sale">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Fire Sale
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>{editingFireSale ? "Edit Fire Sale" : "Add New Fire Sale"}</DialogTitle>
                </DialogHeader>
                <Form {...fireSaleForm}>
                  <form onSubmit={fireSaleForm.handleSubmit(onFireSaleSubmit)} className="space-y-4">
                    <FormField
                      control={fireSaleForm.control}
                      name="product_id"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Product *</FormLabel>
                          <FormControl>
                            <select
                              {...field}
                              className="w-full px-3 py-2 border rounded-md"
                              onChange={(e) => field.onChange(parseInt(e.target.value))}
                              data-testid="select-product"
                            >
                              <option value="">Select a product</option>
                              {products.map((product) => (
                                <option key={product.id} value={product.id}>
                                  {product.name} - {product.sku}
                                </option>
                              ))}
                            </select>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={fireSaleForm.control}
                      name="supplier"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Supplier *</FormLabel>
                          <FormControl>
                            <Input {...field} data-testid="input-fire-sale-supplier" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="grid grid-cols-3 gap-4">
                      <FormField
                        control={fireSaleForm.control}
                        name="original_price"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Original Price *</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                step="0.01"
                                {...field}
                                onChange={(e) => field.onChange(parseFloat(e.target.value))}
                                data-testid="input-original-price"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={fireSaleForm.control}
                        name="sale_price"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Sale Price *</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                step="0.01"
                                {...field}
                                onChange={(e) => field.onChange(parseFloat(e.target.value))}
                                data-testid="input-fire-sale-price"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={fireSaleForm.control}
                        name="discount_percentage"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Discount % *</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                step="0.1"
                                {...field}
                                onChange={(e) => field.onChange(parseFloat(e.target.value))}
                                data-testid="input-discount"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <FormField
                      control={fireSaleForm.control}
                      name="stock_available"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Stock Available *</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              {...field}
                              onChange={(e) => field.onChange(parseInt(e.target.value))}
                              data-testid="input-fire-sale-stock"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={fireSaleForm.control}
                        name="sale_start"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Sale Start *</FormLabel>
                            <FormControl>
                              <Input
                                type="datetime-local"
                                {...field}
                                value={typeof field.value === 'string' ? field.value.slice(0, 16) : ''}
                                data-testid="input-sale-start"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={fireSaleForm.control}
                        name="sale_end"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Sale End *</FormLabel>
                            <FormControl>
                              <Input
                                type="datetime-local"
                                {...field}
                                value={typeof field.value === 'string' ? field.value.slice(0, 16) : ''}
                                data-testid="input-sale-end"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <FormField
                      control={fireSaleForm.control}
                      name="description"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Description</FormLabel>
                          <FormControl>
                            <Textarea {...field} value={field.value || ""} data-testid="input-fire-sale-description" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="flex justify-end gap-2">
                      <Button type="button" variant="outline" onClick={() => {
                        setFireSaleDialogOpen(false);
                        setEditingFireSale(null);
                        fireSaleForm.reset();
                      }}>
                        Cancel
                      </Button>
                      <Button type="submit" disabled={createFireSaleMutation.isPending || updateFireSaleMutation.isPending} data-testid="button-save-fire-sale">
                        {editingFireSale ? "Update Fire Sale" : "Create Fire Sale"}
                      </Button>
                    </div>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>

          {fireSalesLoading ? (
            <div className="space-y-4">
              {[1, 2].map((i) => (
                <Card key={i} className="animate-pulse">
                  <CardHeader>
                    <div className="h-6 bg-gray-200 rounded w-1/3"></div>
                  </CardHeader>
                </Card>
              ))}
            </div>
          ) : fireSales.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <TrendingDown className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground">No fire sales found. Add your first fire sale to get started.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {fireSales.map((sale) => (
                <Card key={sale.id} className="border-red-200 dark:border-red-900" data-testid={`card-admin-fire-sale-${sale.id}`}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <CardTitle className="text-xl">{sale.product.name}</CardTitle>
                          {sale.is_active && (
                            <Badge variant="destructive">ACTIVE</Badge>
                          )}
                        </div>
                        <CardDescription>
                          {sale.supplier} • SKU: {sale.product.sku}
                        </CardDescription>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={() => handleEditFireSale(sale)} data-testid={`button-edit-fire-sale-${sale.id}`}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => deleteFireSaleMutation.mutate(sale.id)} data-testid={`button-delete-fire-sale-${sale.id}`}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-5 gap-4 mb-4">
                      <div>
                        <p className="text-sm text-muted-foreground">Original Price</p>
                        <p className="text-lg font-bold line-through">R {sale.original_price.toFixed(2)}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Sale Price</p>
                        <p className="text-lg font-bold text-red-600">R {sale.sale_price.toFixed(2)}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Discount</p>
                        <p className="text-lg font-bold">{sale.discount_percentage.toFixed(0)}% OFF</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Stock</p>
                        <p className="text-lg font-bold">{sale.stock_available} units</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Period</p>
                        <p className="text-sm">
                          {new Date(sale.sale_start).toLocaleDateString()} - {new Date(sale.sale_end).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    {sale.description && (
                      <p className="text-sm text-muted-foreground">{sale.description}</p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Google Sheets Import Dialog for Products */}
      <Dialog open={sheetsDialogOpen} onOpenChange={setSheetsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Import Products from Google Sheets</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Spreadsheet ID *</label>
              <Input
                value={spreadsheetId}
                onChange={(e) => setSpreadsheetId(e.target.value)}
                placeholder="Enter Google Sheets ID from URL"
                data-testid="input-sheets-id-products"
              />
              <p className="text-xs text-muted-foreground mt-1">
                From the URL: docs.google.com/spreadsheets/d/<strong>SPREADSHEET_ID</strong>/edit
              </p>
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Range (Optional)</label>
              <Input
                value={sheetRange}
                onChange={(e) => setSheetRange(e.target.value)}
                placeholder="Sheet1!A:H"
                data-testid="input-sheets-range-products"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Expected columns: SKU, Name, Category, Supplier, Cost Price, Selling Price, Stock Quantity, Description
              </p>
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" onClick={() => setSheetsDialogOpen(false)}>
                Cancel
              </Button>
              <Button 
                onClick={() => importProductsFromSheetsMutation.mutate({ spreadsheetId, range: sheetRange })}
                disabled={!spreadsheetId || importProductsFromSheetsMutation.isPending}
                data-testid="button-confirm-import-products"
              >
                {importProductsFromSheetsMutation.isPending ? "Importing..." : "Import Products"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Google Sheets Import Dialog for Fire Sales */}
      <Dialog open={fireSaleSheetsDialogOpen} onOpenChange={setFireSaleSheetsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Import Fire Sales from Google Sheets</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Spreadsheet ID *</label>
              <Input
                value={spreadsheetId}
                onChange={(e) => setSpreadsheetId(e.target.value)}
                placeholder="Enter Google Sheets ID from URL"
                data-testid="input-sheets-id-fire-sales"
              />
              <p className="text-xs text-muted-foreground mt-1">
                From the URL: docs.google.com/spreadsheets/d/<strong>SPREADSHEET_ID</strong>/edit
              </p>
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Range (Optional)</label>
              <Input
                value={sheetRange}
                onChange={(e) => setSheetRange(e.target.value)}
                placeholder="Sheet1!A:H"
                data-testid="input-sheets-range-fire-sales"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Expected columns: Product SKU, Name, Sale Price, Discount %, Stock, Start Date, End Date, Description
              </p>
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" onClick={() => setFireSaleSheetsDialogOpen(false)}>
                Cancel
              </Button>
              <Button 
                onClick={() => importFireSalesFromSheetsMutation.mutate({ spreadsheetId, range: sheetRange })}
                disabled={!spreadsheetId || importFireSalesFromSheetsMutation.isPending}
                data-testid="button-confirm-import-fire-sales"
              >
                {importFireSalesFromSheetsMutation.isPending ? "Importing..." : "Import Fire Sales"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
