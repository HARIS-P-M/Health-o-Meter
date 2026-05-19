import React, { useEffect, useMemo, useState } from "react";
import { useFoodLogs } from "@/hooks/useFoodLogs";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Sparkles, AlertCircle } from "lucide-react";
import { getHealthAdvice } from "@/lib/ai-api";

export default function AISuggestions() {
	const [suggestions, setSuggestions] = useState<string>("");
	const [loading, setLoading] = useState(true);
	const [usingFallback, setUsingFallback] = useState(false);
	const { foodLogs } = useFoodLogs();
	const { user } = useAuth();

	const todayLogs = useMemo(() => {
		const today = new Date().toDateString();
		return foodLogs.filter(log => new Date(log.logged_at).toDateString() === today);
	}, [foodLogs]);

	const dailyScore = useMemo(() => {
		if (todayLogs.length === 0) return 0;
		const total = todayLogs.reduce((sum, log) => sum + log.health_score, 0);
		return Math.round(total / todayLogs.length);
	}, [todayLogs]);

	useEffect(() => {
		let isMounted = true;

		const fetchSuggestions = async () => {
			if (!user) {
				if (isMounted) {
					setSuggestions("💡 **Smart Tips:**\n• Sign in to get personalized suggestions\n• Log your meals to improve your health score");
					setUsingFallback(true);
					setLoading(false);
				}
				return;
			}

			setLoading(true);

			const context = {
				mealsLogged: todayLogs.length,
				dailyScore,
				meals: todayLogs.map(log => ({
					name: log.name,
					type: log.meal_type,
					score: log.health_score
				})),
				timeOfDay: new Date().getHours()
			};

			try {
				const result = await getHealthAdvice(
					`Based on this health data: ${JSON.stringify(context)}, provide 2-3 personalized health suggestions in bullet points`,
					"suggestions"
				);

				if (!isMounted) return;

				if (result?.text) {
					setSuggestions(result.text);
					setUsingFallback(!!result.fallback);
					return;
				}

				let fallback = "💡 **Smart Tips:**\n";
				if (todayLogs.length === 0) {
					fallback += "• Start by logging your meals today\n• Track your nutrition to improve health score\n• Aim for 3 balanced meals daily";
				} else if (dailyScore < 50) {
					fallback += "• Try incorporating more vegetables\n• Balance your meals with protein\n• Stay hydrated throughout the day";
				} else if (dailyScore < 70) {
					fallback += "• Add more variety to your meals\n• Include fruits for essential vitamins\n• Keep up the healthy choices!";
				} else {
					fallback += "• Excellent food choices today!\n• Maintain this healthy momentum\n• Keep logging to build streaks";
				}

				setSuggestions(fallback);
				setUsingFallback(true);
			} catch (error) {
				if (!isMounted) return;
				let fallback = "💡 **Smart Tips:**\n";
				if (todayLogs.length === 0) {
					fallback += "• Start by logging your meals today\n• Track your nutrition to improve health score\n• Aim for 3 balanced meals daily";
				} else if (dailyScore < 50) {
					fallback += "• Try incorporating more vegetables\n• Balance your meals with protein\n• Stay hydrated throughout the day";
				} else if (dailyScore < 70) {
					fallback += "• Add more variety to your meals\n• Include fruits for essential vitamins\n• Keep up the healthy choices!";
				} else {
					fallback += "• Excellent food choices today!\n• Maintain this healthy momentum\n• Keep logging to build streaks";
				}

				setSuggestions(fallback);
				setUsingFallback(true);
			} finally {
				if (isMounted) {
					setLoading(false);
				}
			}
		};

		fetchSuggestions();

		return () => {
			isMounted = false;
		};
	}, [user?.id, todayLogs, dailyScore]);

	return (
		<Card className="border-primary/20">
			<CardHeader>
				<CardTitle className="flex items-center gap-2">
					<Sparkles className="w-5 h-5 text-primary" />
					AI Health Suggestions
				</CardTitle>
			</CardHeader>
			<CardContent>
				{loading ? (
					<div className="animate-pulse space-y-2">
						<div className="h-4 bg-muted rounded w-3/4"></div>
						<div className="h-4 bg-muted rounded w-full"></div>
						<div className="h-4 bg-muted rounded w-4/5"></div>
					</div>
				) : usingFallback ? (
					<div className="flex items-start gap-2 text-sm text-orange-600 bg-orange-50 p-3 rounded">
						<AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
						<div>
							<p className="font-medium">AI suggestions unavailable, using Smart Tips</p>
							<p className="text-xs text-orange-600/70 whitespace-pre-wrap">{suggestions}</p>
						</div>
					</div>
				) : (
					<div className="text-sm space-y-2 whitespace-pre-wrap text-foreground">
						{suggestions}
					</div>
				)}
			</CardContent>
		</Card>
	);
}
