"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  CalendarDays, Clock, MapPin, MoreVertical,
  Plus, History, AlertCircle, Loader2, Bell, CheckCircle, IndianRupee, Star,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface Booking {
  id: number;
  service_name: string;
  date: string;
  time: string;
  address: string;
  status: string;
  professional: string | null;
  price: number;
  professional_id?: number;
  has_review?: boolean;
}

const STATUS_MAP: Record<string, { label: string; cls: string }> = {
  pending: { label: "Awaiting Professional", cls: "border-amber-400/20 bg-amber-400/10 text-amber-400" },
  accepted: { label: "Accepted", cls: "border-primary/20 bg-primary/10 text-primary" },
  confirmed: { label: "Confirmed", cls: "border-primary/20 bg-primary/10 text-primary" },
  completed: { label: "Completed", cls: "border-emerald-400/20 bg-emerald-400/10 text-emerald-400" },
  cancelled: { label: "Cancelled", cls: "border-destructive/20 bg-destructive/10 text-destructive" },
};

const ACTIVE_STATUSES = ["pending", "accepted", "confirmed"];

function BookingCard({ booking, onCancel, onComplete }: { booking: Booking; onCancel: (id: number) => void; onComplete: (id: number) => void }) {
  const st = STATUS_MAP[booking.status] ?? { label: booking.status, cls: "border-white/10 bg-white/5 text-gray-400" };
  const isActive = ACTIVE_STATUSES.includes(booking.status);

  return (
    <div className="rounded-xl border border-border/50 bg-card p-5 transition-all duration-200 hover:border-border">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <h3 className="font-display font-semibold text-foreground text-lg">{booking.service_name}</h3>
          <p className="mt-0.5 font-mono text-sm text-muted-foreground">#{booking.id}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0 ml-4">
          <Badge variant="outline" className={st.cls}>{st.label}</Badge>
          {isActive && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground">
                  <MoreVertical className="h-4 w-4" />
                  <span className="sr-only">Booking options</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="border-border/50 bg-card">
                {booking.status === "accepted" && (
                  <DropdownMenuItem onClick={() => onComplete(booking.id)}>
                    <CheckCircle className="h-4 w-4 mr-2 text-emerald-500" />
                    Mark Complete & Pay
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => onCancel(booking.id)}>
                  Cancel Booking
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
        <div className="flex items-center gap-1.5">
          <CalendarDays className="h-4 w-4 text-primary" />
          {booking.date}
        </div>
        <div className="flex items-center gap-1.5">
          <Clock className="h-4 w-4 text-secondary" />
          {booking.time}
        </div>
        <div className="flex items-center gap-1.5">
          <MapPin className="h-4 w-4 text-accent" />
          {booking.address}
        </div>
      </div>

      <div className="mt-3 flex items-center gap-4 text-sm">
        {booking.professional ? (
          <span className="text-muted-foreground">
            Professional: <span className="font-medium text-foreground">{booking.professional}</span>
          </span>
        ) : booking.status === "pending" ? (
          <span className="flex items-center gap-1.5 text-amber-400/80 italic">
            <Bell className="h-3.5 w-3.5" />
            Waiting for a professional to accept…
          </span>
        ) : null}
        
        {booking.status === "accepted" && (
          <Button
            size="sm"
            className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center gap-1"
            onClick={() => onComplete(booking.id)}
          >
            <CheckCircle className="h-4 w-4" />
            Mark Complete & Pay
          </Button>
        )}
        
        {booking.price > 0 && (
          <span className="text-muted-foreground">
            Price: <span className="font-medium text-emerald-400">₹{booking.price}</span>
          </span>
        )}
        {booking.status === "completed" && !booking.has_review && (
          <Button
            size="sm"
            variant="outline"
            className="border-primary/50 text-primary hover:bg-primary/10 font-semibold flex items-center gap-1"
            onClick={() => onComplete(booking.id)} // Re-using onComplete to trigger rating if already completed
          >
            <Star className="h-4 w-4" />
            Rate Service
          </Button>
        )}
        {booking.has_review && (
          <span className="flex items-center gap-1 text-emerald-400/80 text-sm">
            <Star className="h-3.5 w-3.5 fill-current" />
            Reviewed
          </span>
        )}
      </div>


    </div>
  );
}

export function DashboardContent() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelId, setCancelId] = useState<number | null>(null);
  const [completeId, setCompleteId] = useState<number | null>(null);
  const [completing, setCompleting] = useState(false);
  const [ratingId, setRatingId] = useState<number | null>(null);
  const [ratingValue, setRatingValue] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const fetchBookings = async () => {
    try {
      const token = localStorage.getItem('authToken');
      const flaskUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
      const res = await fetch(`${flaskUrl}/api/customer/bookings`, {
        headers: {
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        credentials: "include"
      });
      const ct = res.headers.get("content-type") || "";
      if (res.ok && ct.includes("application/json")) {
        setBookings(await res.json());
      }
    } catch (e) {
      console.error("Failed to fetch bookings", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchBookings(); }, []);

  const upcoming = bookings.filter((b) => ACTIVE_STATUSES.includes(b.status));
  const past = bookings.filter((b) => b.status === "completed" || b.status === "cancelled");
  const totalSpent = bookings.filter(b => b.status === 'completed').reduce((sum, b) => sum + (b.price || 0), 0);

  const handleCancel = (id: number) => setCancelId(id);
  const handleComplete = (id: number) => {
    const b = bookings.find(x => x.id === id);
    if (b?.status === "completed") {
      setRatingId(id);
    } else {
      setCompleteId(id);
    }
  };

  const confirmComplete = async () => {
    if (!completeId) return;
    setCompleting(true);
    try {
      const flaskUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
      const res = await fetch(`${flaskUrl}/api/bookings/${completeId}/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        toast.success(`Payment of ₹${data.total_price || 0} processed successfully!`);
        setBookings((prev) => prev.map((b) => b.id === completeId ? { ...b, status: "completed" } : b));
        // Automatically open rating dialog after successful payment
        setRatingId(completeId);
      } else {
        toast.error(data.error || "Failed to complete booking");
      }
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setCompleting(false);
      setCompleteId(null);
    }
  };

  
  const submitReview = async () => {
    if (!ratingId) return;
    setSubmittingReview(true);
    try {
      const flaskUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
      const res = await fetch(`${flaskUrl}/api/bookings/${ratingId}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating: ratingValue, comment: reviewText }),
        credentials: "include",
      });
      if (res.ok) {
        toast.success("Thank you for your review!");
        setBookings((prev) => prev.map((b) => b.id === ratingId ? { ...b, has_review: true } : b));
        setRatingId(null);
        setReviewText("");
        setRatingValue(5);
      } else {
        const data = await res.json();
        toast.error(data.error || "Failed to submit review");
      }
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setSubmittingReview(false);
    }
  };

  const confirmCancel = async () => {
    if (!cancelId) return;
    try {
      const flaskUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
      await fetch(`${flaskUrl}/api/bookings/${cancelId}/cancel`, {
        method: "PUT", 
        credentials: "include",
      });
      setBookings((prev) => prev.map((b) => b.id === cancelId ? { ...b, status: "cancelled" } : b));
      toast.success("Booking cancelled successfully");
    } catch (e) {
      toast.error("Failed to cancel booking");
    }
    setCancelId(null);
  };

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-black tracking-tight text-white lg:text-4xl">My Dashboard</h1>
          <p className="mt-1 text-muted-foreground">Manage your bookings and service history.</p>
        </div>
        <Button className="bg-gradient-to-r from-primary to-secondary text-background font-semibold hover:opacity-90 glow-sm" asChild>
          <Link href="/services">
            <Plus className="mr-2 h-4 w-4" />
            New Booking
          </Link>
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-border/50 bg-card p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <CalendarDays className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{upcoming.length}</p>
              <p className="text-sm text-muted-foreground">Upcoming</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-border/50 bg-card p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-400/10 text-emerald-400">
              <CheckCircle className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{bookings.filter((b) => b.status === "completed").length}</p>
              <p className="text-sm text-muted-foreground">Completed</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-border/50 bg-card p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
              <AlertCircle className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{bookings.filter((b) => b.status === "cancelled").length}</p>
              <p className="text-sm text-muted-foreground">Cancelled</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-border/50 bg-card p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-400/10 text-amber-400">
              <IndianRupee className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">₹{totalSpent.toLocaleString()}</p>
              <p className="text-sm text-muted-foreground">Total Spent</p>
            </div>
          </div>
        </div>
      </div>

      <Tabs defaultValue="upcoming" className="w-full">
        <TabsList className="bg-muted/50 p-1">
          <TabsTrigger value="upcoming" className="rounded-md px-6 py-2">
            Upcoming ({upcoming.length})
          </TabsTrigger>
          <TabsTrigger value="history" className="rounded-md px-6 py-2">
            History ({past.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upcoming" className="mt-6">
          {upcoming.length > 0 ? (
            <div className="grid gap-4">
              {upcoming.map((b) => (
                <BookingCard key={b.id} booking={b} onCancel={handleCancel} onComplete={handleComplete} />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border/50 py-16 text-center">
              <div className="rounded-full bg-muted/30 p-4">
                <CalendarDays className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-foreground">No upcoming bookings</h3>
              <p className="mt-1 text-muted-foreground">You haven't booked any services yet.</p>
              <Button variant="outline" className="mt-6" asChild>
                <Link href="/services">Browse Services</Link>
              </Button>
            </div>
          )}
        </TabsContent>

        <TabsContent value="history" className="mt-6">
          {past.length > 0 ? (
            <div className="grid gap-4">
              {past.map((b) => (
                <BookingCard key={b.id} booking={b} onCancel={handleCancel} onComplete={handleComplete} />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border/50 py-16 text-center">
              <div className="rounded-full bg-muted/30 p-4">
                <History className="h-8 w-8 text-muted-foreground" />
              </div>
              <p className="mt-4 text-muted-foreground">No booking history found.</p>
            </div>
          )}
        </TabsContent>
      </Tabs>

      <AlertDialog open={cancelId !== null} onOpenChange={(o) => !o && setCancelId(null)}>
        <AlertDialogContent className="border-border bg-card">
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will cancel your booking. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-muted">No, Keep it</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={confirmCancel}>
              Yes, Cancel Booking
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={completeId !== null} onOpenChange={(o) => !o && setCompleteId(null)}>
        <AlertDialogContent className="border-border bg-card">
          <AlertDialogHeader>
            <AlertDialogTitle>Complete Service & Pay?</AlertDialogTitle>
            <AlertDialogDescription>
              By continuing, you confirm that the service was performed to your satisfaction. The professional will be paid from your registered payment method.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={completing}>Go Back</AlertDialogCancel>
            <AlertDialogAction disabled={completing} className="bg-emerald-600 hover:bg-emerald-500 text-white" onClick={confirmComplete}>
              {completing ? "Processing..." : "Confirm & Pay"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>


          <AlertDialog open={ratingId !== null} onOpenChange={(o) => !o && setRatingId(null)}>
        <AlertDialogContent className="border-border bg-card max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-2xl font-bold text-center">Rate Your Experience</AlertDialogTitle>
            <AlertDialogDescription className="text-center">
              How was your service for {bookings.find(b => b.id === ratingId)?.service_name}?
            </AlertDialogDescription>
          </AlertDialogHeader>
          
          <div className="py-6 flex flex-col items-center gap-6">
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  onClick={() => setRatingValue(star)}
                  className="transition-transform hover:scale-110 focus:outline-none"
                >
                  <Star 
                    className={`h-10 w-10 ${star <= ratingValue ? "fill-amber-400 text-amber-400" : "text-muted-foreground"}`} 
                  />
                </button>
              ))}
            </div>
            
            <textarea
              placeholder="Share your experience (optional)..."
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              className="w-full min-h-[100px] bg-muted/30 border border-border rounded-xl p-3 text-foreground resize-none focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>

          <AlertDialogFooter className="flex-col sm:flex-row gap-2">
            <AlertDialogCancel disabled={submittingReview} className="w-full sm:w-auto">Maybe Later</AlertDialogCancel>
            <AlertDialogAction 
              disabled={submittingReview} 
              className="bg-primary text-white w-full sm:w-auto" 
              onClick={submitReview}
            >
              {submittingReview ? "Submitting..." : "Submit Review"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
