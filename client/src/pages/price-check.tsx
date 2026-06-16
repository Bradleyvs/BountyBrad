import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Search, Package, TrendingDown, Clock, DollarSign, ArrowLeft, Download, Database } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link } from "wouter";
import type { Product, FireSale } from "@shared/schema";
import { formatDistanceToNow } from "date-fns";
import { useToast } from "@/hooks/use-toast";

export default function PriceCheck() {
  const [searchQuery, setSearchQuery] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: allProducts = [], isLoading: productsLoading } = useQuery<Product[]>({
    queryKey: ["/api/products"],
  });

  const addDummyDataMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch("/api/products/dummy-data", {
        method: "POST",
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error(await response.text());
      }
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/fire-sales"] });
      toast({
        title: "Success",
        description: data.message || "Dummy data added successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const downloadExcel = (type: 'products' | 'fire-sales') => {
    const data = type === 'products' ? allProducts : fireSales;
    
    if (data.length === 0) {
      toast({
        title: "No Data",
        description: `No ${type === 'products' ? 'products' : 'fire sales'} to download`,
        variant: "destructive",
      });
      return;
    }

    // Convert data to CSV
    let csv = '';
    if (type === 'products') {
      csv = 'SKU,Name,Category,Supplier,Price,Stock Quantity,Description\n';
      allProducts.forEach(product => {
        csv += `${product.sku},"${product.name}","${product.category}","${product.supplier}",${product.selling_price},${product.stock_quantity || 0},"${product.description || ''}"\n`;
      });
    } else {
      csv = 'Product SKU,Product Name,Supplier,Original Price,Sale Price,Discount %,Stock Available,Sale Start,Sale End,Description,Is Active\n';
      fireSales.forEach(sale => {
        csv += `${sale.product.sku},"${sale.product.name}","${sale.supplier}",${sale.original_price},${sale.sale_price},${sale.discount_percentage},${sale.stock_available},"${new Date(sale.sale_start).toISOString()}","${new Date(sale.sale_end).toISOString()}","${sale.description || ''}",${sale.is_active}\n`;
      });
    }

    // Create download link
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${type}-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);

    toast({
      title: "Download Started",
      description: `${type === 'products' ? 'Products' : 'Fire Sales'} exported successfully`,
    });
  };

  const { data: searchResults = [], isLoading: searchLoading } = useQuery<Product[]>({
    queryKey: [`/api/products?search=${searchQuery}`],
    enabled: searchQuery.length > 0,
  });

  const { data: fireSales = [], isLoading: fireSalesLoading } = useQuery<(FireSale & { product: Product })[]>({
    queryKey: ["/api/fire-sales?active=true"],
  });

  const displayProducts = searchQuery ? searchResults : allProducts;

  const isFireSaleActive = (sale: FireSale) => {
    const now = new Date();
    const start = new Date(sale.sale_start);
    const end = new Date(sale.sale_end);
    return now >= start && now <= end;
  };

  const getTimeRemaining = (endDate: Date) => {
    try {
      return formatDistanceToNow(new Date(endDate), { addSuffix: true });
    } catch {
      return "Soon";
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <Link href="/dashboard">
        <Button variant="ghost" className="mb-4" data-testid="button-back-dashboard">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Dashboard
        </Button>
      </Link>
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Price Check</h1>
        <p className="text-muted-foreground">
          Check hardware pricing and view current fire sales
        </p>
      </div>

      <Tabs defaultValue="products" className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-6">
          <TabsTrigger value="products" data-testid="tab-products">
            <Package className="h-4 w-4 mr-2" />
            Product Pricing
          </TabsTrigger>
          <TabsTrigger value="fire-sales" data-testid="tab-fire-sales">
            <TrendingDown className="h-4 w-4 mr-2" />
            Fire Sales
            {fireSales.length > 0 && (
              <Badge variant="destructive" className="ml-2">
                {fireSales.length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="products" className="space-y-4">
          <div className="flex gap-2 justify-end">
            <Button
              variant="outline"
              onClick={() => addDummyDataMutation.mutate()}
              disabled={addDummyDataMutation.isPending}
              data-testid="button-add-dummy-data"
            >
              <Database className="h-4 w-4 mr-2" />
              {addDummyDataMutation.isPending ? "Adding..." : "Add Dummy Data"}
            </Button>
            <Button
              variant="outline"
              onClick={() => downloadExcel('products')}
              disabled={allProducts.length === 0}
              data-testid="button-download-products"
            >
              <Download className="h-4 w-4 mr-2" />
              Download Products
            </Button>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              type="text"
              placeholder="Search by product name, SKU, category, or supplier..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
              data-testid="input-search-products"
            />
          </div>

          {(productsLoading || searchLoading) ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <Card key={i}>
                  <CardHeader className="animate-pulse">
                    <div className="h-6 bg-gray-200 rounded w-3/4 mb-2"></div>
                    <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                  </CardHeader>
                  <CardContent className="animate-pulse">
                    <div className="h-4 bg-gray-200 rounded w-full mb-2"></div>
                    <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : displayProducts.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <Package className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground">
                  {searchQuery
                    ? "No products found matching your search"
                    : "No products available"}
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {displayProducts.map((product) => (
                <Card key={product.id} data-testid={`card-product-${product.id}`}>
                  <CardHeader>
                    <div className="flex justify-between items-start mb-2">
                      <CardTitle className="text-lg">{product.name}</CardTitle>
                      <Badge variant="outline" data-testid={`badge-category-${product.id}`}>
                        {product.category || "Uncategorized"}
                      </Badge>
                    </div>
                    <CardDescription>
                      SKU: {product.sku}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">Supplier:</span>
                      <span className="font-medium">{product.supplier}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">Price:</span>
                      <span className="font-bold text-lg" data-testid={`text-selling-${product.id}`}>
                        R {product.selling_price.toFixed(2)}
                      </span>
                    </div>
                    {product.stock_quantity !== null && (
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-muted-foreground">Stock:</span>
                        <span className={product.stock_quantity > 0 ? "text-green-600" : "text-red-600"}>
                          {product.stock_quantity} units
                        </span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="fire-sales" className="space-y-4">
          <div className="flex justify-end mb-4">
            <Button
              variant="outline"
              onClick={() => downloadExcel('fire-sales')}
              disabled={fireSales.length === 0}
              data-testid="button-download-fire-sales"
            >
              <Download className="h-4 w-4 mr-2" />
              Download Fire Sales
            </Button>
          </div>
          {fireSalesLoading ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {[1, 2].map((i) => (
                <Card key={i}>
                  <CardHeader className="animate-pulse">
                    <div className="h-6 bg-gray-200 rounded w-3/4 mb-2"></div>
                    <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                  </CardHeader>
                </Card>
              ))}
            </div>
          ) : fireSales.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <TrendingDown className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground">No active fire sales at the moment</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {fireSales.filter(sale => isFireSaleActive(sale)).map((sale) => (
                <Card key={sale.id} className="border-red-200 dark:border-red-900" data-testid={`card-fire-sale-${sale.id}`}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <CardTitle className="text-xl">{sale.product.name}</CardTitle>
                          <Badge variant="destructive" className="animate-pulse">
                            FIRE SALE
                          </Badge>
                        </div>
                        <CardDescription>
                          {sale.supplier} • SKU: {sale.product.sku}
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {sale.description && (
                      <p className="text-sm text-muted-foreground">{sale.description}</p>
                    )}
                    
                    <div className="grid grid-cols-2 gap-4 p-4 bg-red-50 dark:bg-red-950 rounded-lg">
                      <div>
                        <p className="text-sm text-muted-foreground line-through">
                          Was: R {sale.original_price.toFixed(2)}
                        </p>
                        <p className="text-2xl font-bold text-red-600 dark:text-red-400" data-testid={`text-sale-price-${sale.id}`}>
                          R {sale.sale_price.toFixed(2)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-muted-foreground">Save</p>
                        <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                          {sale.discount_percentage.toFixed(0)}% OFF
                        </p>
                      </div>
                    </div>

                    <div className="flex justify-between items-center pt-2 border-t">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Clock className="h-4 w-4" />
                        <span>Ends {getTimeRemaining(sale.sale_end)}</span>
                      </div>
                      <Badge variant="outline">
                        {sale.stock_available} units available
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
