import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import Navigation from "@/components/Navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { 
  Package, 
  Calendar,
  Building2,
  Eye,
  Users,
  Truck,
  CheckCircle2,
  Clock,
  XCircle,
  Sparkles,
  ArrowRight,
  MapPin,
  FileText
} from "lucide-react";

interface Order {
  id: number;
  total_amount: number;
  order_status: string;
  payment_status: string;
  shipping_address: string;
  notes?: string;
  order_date: string;
  updated_at: string;
}

interface OrderWithItems extends Order {
  items: {
    id: number;
    quantity: number;
    price_per_item: number;
    total_price: number;
    item_status: string;
    lead: {
      id: number;
      company_name: string;
      contact_name: string;
      deal_description: string;
      participant: {
        id: number;
        full_name: string;
      };
    };
  }[];
}

export default function Orders() {
  const { user } = useAuth();
  const [selectedOrder, setSelectedOrder] = useState<OrderWithItems | null>(null);
  
  const { data: orders, isLoading } = useQuery<Order[]>({
    queryKey: ["/api/orders"],
  });

  const { data: orderDetails } = useQuery<OrderWithItems>({
    queryKey: ["/api/orders", selectedOrder?.id],
    enabled: !!selectedOrder?.id,
  });

  const formatCurrency = (amount: number) => {
    return `R ${amount?.toLocaleString() || 0}`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-ZA", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString("en-ZA", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getOrderStatusBadge = (status: string) => {
    switch (status) {
      case "Pending":
        return <Badge className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-100"><Clock className="h-3 w-3 mr-1" />{status}</Badge>;
      case "Confirmed":
        return <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-100"><CheckCircle2 className="h-3 w-3 mr-1" />{status}</Badge>;
      case "Processing":
        return <Badge className="bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-100"><Package className="h-3 w-3 mr-1" />{status}</Badge>;
      case "Shipped":
        return <Badge className="bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-100"><Truck className="h-3 w-3 mr-1" />{status}</Badge>;
      case "Delivered":
        return <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100"><CheckCircle2 className="h-3 w-3 mr-1" />{status}</Badge>;
      case "Cancelled":
        return <Badge className="bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100"><XCircle className="h-3 w-3 mr-1" />{status}</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getPaymentStatusBadge = (status: string) => {
    switch (status) {
      case "Pending":
        return <Badge variant="outline" className="text-yellow-600"><Clock className="h-3 w-3 mr-1" />Pending Payment</Badge>;
      case "Paid":
        return <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100"><CheckCircle2 className="h-3 w-3 mr-1" />Paid</Badge>;
      case "Failed":
        return <Badge className="bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100"><XCircle className="h-3 w-3 mr-1" />Failed</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center">Loading orders...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-green-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      <Navigation />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
        {/* Header */}
        <div className="mb-12">
          <div className="flex items-center gap-3 mb-3">
            <Badge className="px-4 py-2 text-sm font-medium bg-gradient-to-r from-green-600 to-blue-600 border-0">
              <Sparkles className="h-3 w-3 mr-1 inline" />
              Order History
            </Badge>
          </div>
          
          <h1 className="text-4xl md:text-5xl font-bold mb-3 bg-gradient-to-r from-gray-900 via-green-900 to-blue-900 dark:from-white dark:via-green-100 dark:to-blue-100 bg-clip-text text-transparent">
            My Orders
          </h1>
          
          <p className="text-lg text-gray-600 dark:text-gray-300">
            Track and manage your deal purchases
          </p>
        </div>

        {/* Orders List */}
        {orders && orders.length > 0 ? (
          <div className="space-y-6">
            {orders.map((order) => (
              <Card key={order.id} className="border-2 shadow-lg hover:shadow-xl transition-shadow">
                <CardContent className="p-6">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-4 mb-4">
                        <div className="bg-gradient-to-br from-green-100 to-green-200 dark:from-green-900 dark:to-green-800 w-16 h-16 rounded-xl flex items-center justify-center">
                          <Package className="h-8 w-8 text-green-600 dark:text-green-300" />
                        </div>
                        
                        <div>
                          <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1">
                            Order #{order.id}
                          </h3>
                          <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                            <Calendar className="h-4 w-4" />
                            <span>Placed on {formatDate(order.order_date)}</span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Order Status</p>
                          {getOrderStatusBadge(order.order_status)}
                        </div>
                        
                        <div>
                          <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Payment Status</p>
                          {getPaymentStatusBadge(order.payment_status)}
                        </div>
                        
                        <div>
                          <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Total Amount</p>
                          <p className="text-xl font-bold text-green-600 dark:text-green-400">
                            {formatCurrency(order.total_amount)}
                          </p>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex flex-col gap-2">
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button 
                            variant="outline"
                            onClick={() => setSelectedOrder(order as OrderWithItems)}
                            className="w-full md:w-auto"
                          >
                            <Eye className="h-4 w-4 mr-2" />
                            View Details
                          </Button>
                        </DialogTrigger>
                        
                        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                          <DialogHeader>
                            <DialogTitle className="text-2xl">
                              Order #{selectedOrder?.id || order.id} Details
                            </DialogTitle>
                          </DialogHeader>
                          
                          {orderDetails && (
                            <div className="space-y-6">
                              {/* Order Summary */}
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-900/20 dark:to-blue-900/20 rounded-lg border-2 border-green-200 dark:border-green-800">
                                <div>
                                  <p className="text-xs text-gray-600 dark:text-gray-400 mb-1 uppercase tracking-wide">Order Status</p>
                                  {getOrderStatusBadge(orderDetails.order_status)}
                                </div>
                                
                                <div>
                                  <p className="text-xs text-gray-600 dark:text-gray-400 mb-1 uppercase tracking-wide">Payment Status</p>
                                  {getPaymentStatusBadge(orderDetails.payment_status)}
                                </div>
                                
                                <div>
                                  <p className="text-xs text-gray-600 dark:text-gray-400 mb-1 uppercase tracking-wide">Total Amount</p>
                                  <p className="text-xl font-bold text-green-600 dark:text-green-400">
                                    {formatCurrency(orderDetails.total_amount)}
                                  </p>
                                </div>
                              </div>

                              {/* Order Items */}
                              <div>
                                <h4 className="font-bold text-lg mb-4 flex items-center gap-2">
                                  <Package className="h-5 w-5" />
                                  Order Items ({orderDetails.items.length})
                                </h4>
                                
                                <div className="space-y-4">
                                  {orderDetails.items.map((item) => (
                                    <Card key={item.id} className="border">
                                      <CardContent className="p-4">
                                        <div className="flex items-start gap-4">
                                          <div className="bg-gradient-to-br from-blue-100 to-blue-200 dark:from-blue-900 dark:to-blue-800 w-12 h-12 rounded-lg flex items-center justify-center">
                                            <Building2 className="h-6 w-6 text-blue-600 dark:text-blue-300" />
                                          </div>
                                          
                                          <div className="flex-1">
                                            <div className="flex items-start justify-between mb-2">
                                              <div>
                                                <h5 className="font-bold text-gray-900 dark:text-white">
                                                  {item.lead.company_name}
                                                </h5>
                                                <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                                                  <Users className="h-4 w-4" />
                                                  <span>{item.lead.contact_name}</span>
                                                  <span>•</span>
                                                  <span>by {item.lead.participant.full_name}</span>
                                                </div>
                                              </div>
                                              
                                              <div className="text-right">
                                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                                  {formatCurrency(item.price_per_item)} × {item.quantity}
                                                </p>
                                                <p className="font-bold text-blue-600 dark:text-blue-400">
                                                  {formatCurrency(item.total_price)}
                                                </p>
                                              </div>
                                            </div>
                                            
                                            <p className="text-sm text-gray-700 dark:text-gray-300 mb-2 line-clamp-2">
                                              {item.lead.deal_description}
                                            </p>
                                            
                                            {getOrderStatusBadge(item.item_status)}
                                          </div>
                                        </div>
                                      </CardContent>
                                    </Card>
                                  ))}
                                </div>
                              </div>

                              {/* Shipping Information */}
                              {orderDetails.shipping_address && (
                                <div>
                                  <h4 className="font-bold text-lg mb-3 flex items-center gap-2">
                                    <MapPin className="h-5 w-5" />
                                    Shipping Address
                                  </h4>
                                  <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border">
                                    <p className="text-gray-700 dark:text-gray-300 whitespace-pre-line">
                                      {orderDetails.shipping_address}
                                    </p>
                                  </div>
                                </div>
                              )}

                              {/* Order Notes */}
                              {orderDetails.notes && (
                                <div>
                                  <h4 className="font-bold text-lg mb-3 flex items-center gap-2">
                                    <FileText className="h-5 w-5" />
                                    Order Notes
                                  </h4>
                                  <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border">
                                    <p className="text-gray-700 dark:text-gray-300">
                                      {orderDetails.notes}
                                    </p>
                                  </div>
                                </div>
                              )}

                              {/* Order Timeline */}
                              <div>
                                <h4 className="font-bold text-lg mb-3 flex items-center gap-2">
                                  <Calendar className="h-5 w-5" />
                                  Order Timeline
                                </h4>
                                <div className="space-y-2 text-sm">
                                  <div className="flex items-center gap-2">
                                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                                    <span>Order placed on {formatDateTime(orderDetails.order_date)}</span>
                                  </div>
                                  {orderDetails.updated_at !== orderDetails.order_date && (
                                    <div className="flex items-center gap-2">
                                      <Clock className="h-4 w-4 text-blue-600" />
                                      <span>Last updated on {formatDateTime(orderDetails.updated_at)}</span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          )}
                        </DialogContent>
                      </Dialog>
                      
                      {order.order_status === "Pending" && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full md:w-auto text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20 border-red-200 dark:border-red-800"
                        >
                          Cancel Order
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-20">
            <div className="bg-gradient-to-br from-green-50 to-blue-50 dark:from-green-900/20 dark:to-blue-900/20 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6">
              <Package className="h-12 w-12 text-gray-400 dark:text-gray-600" />
            </div>
            <h2 className="text-3xl font-bold mb-4 text-gray-900 dark:text-gray-100">
              No Orders Yet
            </h2>
            <p className="text-gray-600 dark:text-gray-400 text-lg mb-8">
              Start shopping in our marketplace to see your orders here
            </p>
            <Button 
              onClick={() => window.location.href = '/marketplace'}
              className="bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700 text-white px-8 py-3"
            >
              Browse Marketplace
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}