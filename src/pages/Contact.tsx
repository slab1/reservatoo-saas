import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { MapPin, Phone, Mail, Clock, Send, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Link } from "react-router-dom";
import { SEO } from "@/components/seo/SEO";
import { contactApi } from "@/api/contact";
import { useAuth } from "@/hooks/use-auth";

export default function Contact() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
    type: ""
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [cooldownRemaining, setCooldownRemaining] = useState(0);
  const lastSubmissionRef = useRef<{ email: string; message: string; at: number } | null>(null);
  const { user } = useAuth();

  const COOLDOWN_SECONDS = 30;

  useEffect(() => {
    if (cooldownRemaining <= 0) return;
    const timer = setInterval(() => {
      setCooldownRemaining((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownRemaining]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Honeypot: bots fill hidden field — silently reject.
    if (honeypot.trim() !== "") {
      return;
    }

    // Client cooldown: block resubmits for 30s after success.
    if (cooldownRemaining > 0) {
      toast.error(`Please wait ${cooldownRemaining}s before sending another message.`);
      return;
    }

    // Duplicate check: same email+message within cooldown window.
    const last = lastSubmissionRef.current;
    if (
      last &&
      last.email === formData.email &&
      last.message === formData.message &&
      Date.now() - last.at < COOLDOWN_SECONDS * 1000
    ) {
      toast.error("Duplicate message blocked. Please wait before resending.");
      return;
    }
    
    if (!formData.name || !formData.email || !formData.subject || !formData.message) {
      toast.error("Please fill in all required fields");
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      const params = new URLSearchParams(window.location.search);
      const restaurantId = params.get("restaurant_id");
      const messageData = {
        name: formData.name,
        email: formData.email,
        subject: formData.subject,
        message: formData.message,
        type: formData.type || 'general',
        user_id: user?.id,
        restaurant_id: restaurantId || null
      };
      
      const result = await contactApi.submit(messageData);
      
      if (result) {
        const ref = result.id ? ` Ticket #${result.id.slice(0, 8)} — we'll reply by email.` : " We'll reply by email.";
        toast.success(`Message sent successfully!${ref}`);
        lastSubmissionRef.current = { email: formData.email, message: formData.message, at: Date.now() };
        setCooldownRemaining(COOLDOWN_SECONDS);
        setHoneypot("");
        setFormData({ name: "", email: "", subject: "", message: "", type: "" });
      } else {
        toast.error("Failed to send message. Please try again.");
      }
    } catch (error) {
      console.error("Error submitting contact form:", error);
      toast.error("Failed to send message. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const contactInfo = [
    {
      icon: MapPin,
      title: "Office Address",
      details: ["123 Restaurant Row", "Foodie District, FD 12345"]
    },
    {
      icon: Phone,
      title: "Phone Number",
      details: ["+1 (555) 123-4567", "Mon-Fri 9AM-6PM PST"]
    },
    {
      icon: Mail,
      title: "Email Address",
      details: ["support@reservatoo.com", "partnerships@reservatoo.com"]
    },
    {
      icon: Clock,
      title: "Business Hours",
      details: ["Mon-Fri: 9AM-6PM PST", "Sat-Sun: 10AM-4PM PST"]
    }
  ];

  return (
    <div className="min-h-screen">
      <SEO
        title="Contact Reservatoo"
        description="Get in touch with the Reservatoo team for support, partnerships, or press inquiries."
        canonical="/contact"
      />
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-primary/10 to-secondary/10 py-16 md:py-24">
        <div className="container mx-auto px-4 md:px-6">
          <div className="text-center max-w-3xl mx-auto">
            <Badge variant="outline" className="mb-4">Contact Us</Badge>
            <h1 className="text-4xl md:text-5xl font-bold mb-6">
              Get in Touch
            </h1>
            <p className="text-xl text-muted-foreground">
              Have questions? We'd love to hear from you. Send us a message and we'll respond as soon as possible.
            </p>
          </div>
        </div>
      </section>

      {/* Contact Form & Info */}
      <section className="py-16">
        <div className="container mx-auto px-4 md:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            {/* Contact Form */}
            <Card>
              <CardHeader>
                <CardTitle>Send us a message</CardTitle>
                <CardDescription>
                  Fill out the form below and we'll get back to you within 24 hours.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="name">Name</Label>
                      <Input
                        id="name"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="Your name"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="email">Email</Label>
                      <Input
                        id="email"
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="your@email.com"
                        required
                      />
                    </div>
                  </div>
                  
                  <div>
                    <Label htmlFor="type">Inquiry Type</Label>
                    <Select value={formData.type} onValueChange={(value) => setFormData({ ...formData, type: value })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select inquiry type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="general">General Question</SelectItem>
                        <SelectItem value="support">Technical Support</SelectItem>
                        <SelectItem value="partnership">Restaurant Partnership</SelectItem>
                        <SelectItem value="feedback">Feedback</SelectItem>
                        <SelectItem value="press">Press Inquiry</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="subject">Subject</Label>
                    <Input
                      id="subject"
                      value={formData.subject}
                      onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                      placeholder="Brief description of your inquiry"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="message">Message</Label>
                    <Textarea
                      id="message"
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      placeholder="Tell us more about your inquiry..."
                      rows={6}
                      required
                    />
                  </div>

                  {/* Honeypot spam guard: hidden from real users, bots fill it. */}
                  <div className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden" aria-hidden="true">
                    <Label htmlFor="company_website">Company website</Label>
                    <Input
                      id="company_website"
                      name="company_website"
                      value={honeypot}
                      onChange={(e) => setHoneypot(e.target.value)}
                      placeholder="Leave blank"
                      autoComplete="off"
                      tabIndex={-1}
                    />
                  </div>

                  <Button type="submit" className="w-full" disabled={isSubmitting || cooldownRemaining > 0}>
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Sending...
                      </>
                    ) : cooldownRemaining > 0 ? (
                      <>
                        <Send className="h-4 w-4 mr-2" />
                        Please wait {cooldownRemaining}s
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4 mr-2" />
                        Send Message
                      </>
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Contact Information */}
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold mb-4">Contact Information</h2>
                <p className="text-muted-foreground mb-8">
                  Whether you're a diner with questions or a restaurant looking to partner with us, 
                  we're here to help.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-6">
                {contactInfo.map((info) => (
                  <Card key={info.title}>
                    <CardContent className="p-6">
                      <div className="flex items-start space-x-4">
                        <div className="bg-primary/10 p-3 rounded-lg">
                          <info.icon className="h-6 w-6 text-primary" />
                        </div>
                        <div>
                          <h3 className="font-semibold mb-2">{info.title}</h3>
                          {info.details.map((detail, index) => (
                            <p key={index} className="text-muted-foreground text-sm">
                              {detail}
                            </p>
                          ))}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* FAQ Link */}
              <Card>
                <CardContent className="p-6">
                  <h3 className="font-semibold mb-2">Frequently Asked Questions</h3>
                  <p className="text-muted-foreground text-sm mb-4">
                    Looking for quick answers? Check out our FAQ section.
                  </p>
                  <Button variant="outline" size="sm" asChild>
                    <Link to="/help">View FAQ</Link>
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Map Section */}
      <section className="py-16 bg-muted/50">
        <div className="container mx-auto px-4 md:px-6">
          <Card>
            <CardContent className="p-6">
              <h3 className="text-xl font-bold mb-4">Our Location</h3>
              <div className="bg-gray-100 rounded-lg h-64 flex items-center justify-center text-muted-foreground">
                <p>Interactive map would be displayed here</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}
