import { useState, useEffect } from "react";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, useStripe, useElements } from "@stripe/react-stripe-js";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { ArrowLeft, CreditCard } from "lucide-react";
import { Link } from "wouter";

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLIC_KEY!);

const CheckoutForm = ({ amount, onSuccess }: { amount: number; onSuccess: () => void }) => {
  const stripe = useStripe();
  const elements = useElements();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setIsLoading(true);

    const { error } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: window.location.origin + "/payment?success=true",
      },
    });

    if (error) {
      toast({
        title: "Payment Failed",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Payment Successful",
        description: "Your account has been funded successfully!",
      });
      onSuccess();
    }

    setIsLoading(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <PaymentElement />
      <Button 
        type="submit" 
        disabled={!stripe || isLoading} 
        className="w-full"
        size="lg"
      >
        {isLoading ? "Processing..." : `Pay £${amount}`}
      </Button>
    </form>
  );
};

export default function Payment() {
  const [amount, setAmount] = useState<string>("25");
  const [clientSecret, setClientSecret] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const createPaymentIntent = async () => {
    if (!amount || parseFloat(amount) < 5) {
      toast({
        title: "Invalid Amount",
        description: "Minimum payment amount is £5",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      const response = await apiRequest("POST", "/api/payments/create-payment-intent", {
        amount: parseFloat(amount),
      });
      
      const data = await response.json();
      setClientSecret(data.clientSecret);
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to create payment intent",
        variant: "destructive",
      });
    }
    setIsLoading(false);
  };

  const handleSuccess = () => {
    setClientSecret("");
    setAmount("25");
    toast({
      title: "Success",
      description: "Payment completed successfully!",
    });
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl">
      <div className="mb-6">
        <Link href="/dashboard">
          <Button variant="ghost" size="sm" className="mb-4">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
        </Link>
        <h1 className="text-3xl font-bold mb-2">Fund Your Account</h1>
        <p className="text-muted-foreground">
          Add money to your account balance to get started with the referral system.
        </p>
      </div>

      {!clientSecret ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="w-5 h-5" />
              Payment Amount
            </CardTitle>
            <CardDescription>
              Choose how much you'd like to add to your account balance
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="amount">Amount (£)</Label>
              <Input
                id="amount"
                type="number"
                min="5"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="25.00"
              />
              <p className="text-sm text-muted-foreground">
                Minimum amount: £5.00
              </p>
            </div>

            <div className="grid gap-2">
              <div className="flex items-center justify-between text-sm">
                <span>Payment amount:</span>
                <span className="font-medium">£{amount}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span>Processing fee:</span>
                <span className="font-medium">£0.00</span>
              </div>
              <div className="border-t pt-2 flex items-center justify-between font-medium">
                <span>Total:</span>
                <span>£{amount}</span>
              </div>
            </div>

            <Button 
              onClick={createPaymentIntent} 
              disabled={isLoading || !amount || parseFloat(amount) < 5}
              className="w-full"
              size="lg"
            >
              {isLoading ? "Setting up payment..." : "Proceed to Payment"}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Complete Payment</CardTitle>
            <CardDescription>
              Securely complete your payment of £{amount}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Elements 
              stripe={stripePromise} 
              options={{ 
                clientSecret,
                appearance: { theme: 'stripe' }
              }}
            >
              <CheckoutForm amount={parseFloat(amount)} onSuccess={handleSuccess} />
            </Elements>
          </CardContent>
        </Card>
      )}
    </div>
  );
}