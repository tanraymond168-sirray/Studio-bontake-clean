

"use client";

import * as React from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useUser } from "@/contexts/user-context";
import { getPerformanceDataForUser, getTeamPerformanceData, type PerformanceData, type TeamMemberPerformance } from "@/services/performance";
import { Skeleton } from "@/components/ui/skeleton";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { MoreHorizontal, Bot, Loader2 } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { coachFeedback } from "@/ai/flows/feedback-coach-flow";
import { useToast } from "@/hooks/use-toast";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const getStatusColor = (status: string) => {
    switch (status) {
        case 'On Track': return 'bg-green-500';
        case 'At Risk': return 'bg-yellow-500';
        case 'Off Track': return 'bg-destructive';
        default: return 'bg-muted';
    }
}

const MyGoalsTab = ({ userId, companyId }: { userId: string, companyId: string }) => {
    const [data, setData] = React.useState<PerformanceData | null>(null);
    const [isLoading, setIsLoading] = React.useState(true);

    React.useEffect(() => {
        getPerformanceDataForUser(userId).then(setData).finally(() => setIsLoading(false));
    }, [userId]);

    if (isLoading) return <Skeleton className="h-64 w-full" />;
    if (!data) return <p>No performance data found.</p>;

    return (
        <div className="space-y-6">
            {data.goals.map(goal => (
                <Card key={goal.id}>
                    <CardHeader>
                        <div className="flex justify-between items-start">
                            <CardTitle>{goal.title}</CardTitle>
                             <div className="flex items-center gap-2">
                                <div className={cn("w-3 h-3 rounded-full", getStatusColor(goal.status))} />
                                <span className="text-sm font-medium">{goal.status}</span>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {goal.keyResults.map(kr => (
                            <div key={kr.id} className="space-y-2">
                                <div className="flex justify-between items-center">
                                    <Label className="text-sm">{kr.description}</Label>
                                    <span className="text-sm font-semibold">{kr.progress}%</span>
                                </div>
                                <Progress value={kr.progress} />
                            </div>
                        ))}
                    </CardContent>
                </Card>
            ))}
             <Card>
                <CardHeader><CardTitle>Past Reviews</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                    {data.reviews.map(review => (
                        <div key={review.id} className="p-4 bg-muted rounded-md">
                            <p className="font-semibold text-sm">Feedback for {review.cycleId}</p>
                            <p className="text-xs text-muted-foreground">From: {review.reviewerName}</p>
                            <blockquote className="mt-2 border-l-2 pl-4 italic text-sm">
                                {review.feedback}
                            </blockquote>
                        </div>
                    ))}
                </CardContent>
            </Card>
        </div>
    );
}

const ReviewDialog = ({
    member,
    isOpen,
    onOpenChange,
    companyId,
}: {
    member: TeamMemberPerformance | null,
    isOpen: boolean,
    onOpenChange: (open: boolean) => void;
    companyId: string;
}) => {
    const { toast } = useToast();
    const [selfAssessment, setSelfAssessment] = React.useState("Completed all key results for Project Phoenix ahead of schedule.");
    const [managerFeedback, setManagerFeedback] = React.useState("Good progress on Phoenix. Needs to improve communication on blockers.");
    const [isRefining, setIsRefining] = React.useState(false);

    if (!member) return null;

    const handleRefine = async () => {
        if (!managerFeedback) return;
        setIsRefining(true);
        try {
            const result = await coachFeedback({ rawFeedback: managerFeedback, companyId });
            setManagerFeedback(result.refinedFeedback);
            toast({ title: "Feedback Refined", description: "Your feedback has been improved by AI." });
        } catch (error) {
            console.error(error);
            toast({ title: "Error", description: "Could not refine feedback.", variant: "destructive" });
        } finally {
            setIsRefining(false);
        }
    }

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Performance Review: {member.employeeName}</DialogTitle>
                    <DialogDescription>Q3 2024 Cycle</DialogDescription>
                </DialogHeader>
                <div className="space-y-6 py-4 max-h-[70vh] overflow-y-auto pr-4">
                    <div className="space-y-2">
                        <Label>Employee Self-Assessment</Label>
                        <Textarea value={selfAssessment} onChange={(e) => setSelfAssessment(e.target.value)} rows={4} />
                    </div>
                     <div className="space-y-2">
                        <div className="flex justify-between items-center">
                            <Label>Manager's Feedback</Label>
                             <Button variant="ghost" size="sm" onClick={handleRefine} disabled={isRefining}>
                                {isRefining ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Bot className="mr-2 h-4 w-4"/>}
                                Refine with AI
                            </Button>
                        </div>
                        <Textarea value={managerFeedback} onChange={(e) => setManagerFeedback(e.target.value)} rows={6} />
                    </div>
                    <div className="space-y-2">
                        <Label>Overall Performance Rating</Label>
                        <Slider defaultValue={[3]} max={5} step={1} />
                        <div className="flex justify-between text-xs text-muted-foreground">
                            <span>Needs Improvement</span>
                            <span>Meets Expectations</span>
                            <span>Exceeds Expectations</span>
                        </div>
                    </div>
                </div>
                 <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
                    <Button>Submit Review</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

const ManagerView = ({ managerId }: { managerId: string }) => {
    const [teamData, setTeamData] = React.useState<TeamMemberPerformance[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);
    const [selectedMember, setSelectedMember] = React.useState<TeamMemberPerformance | null>(null);
    const [isReviewDialogOpen, setIsReviewDialogOpen] = React.useState(false);

    React.useEffect(() => {
        getTeamPerformanceData(managerId).then(setTeamData).finally(() => setIsLoading(false));
    }, [managerId]);

    const handleStartReview = (member: TeamMemberPerformance) => {
        setSelectedMember(member);
        setIsReviewDialogOpen(true);
    }
    
    const getStatusBadgeClass = (status: string) => {
        switch(status) {
            case 'Completed': return 'bg-green-500/20 text-green-700';
            case 'In Progress': return 'bg-blue-500/20 text-blue-700';
            case 'Not Started':
            default: return 'bg-muted text-muted-foreground';
        }
    }

    if (isLoading) return <Skeleton className="h-64 w-full" />;

    return (
        <>
            <ReviewDialog member={selectedMember} isOpen={isReviewDialogOpen} onOpenChange={setIsReviewDialogOpen} companyId="C-001" />
            <Card>
                <CardHeader>
                    <CardTitle>Team Overview</CardTitle>
                    <CardDescription>Track goal progress and manage performance reviews for your direct reports.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="rounded-md border">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Employee</TableHead>
                                    <TableHead>Goal Progress</TableHead>
                                    <TableHead>Review Status</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {teamData.map(member => (
                                    <TableRow key={member.employeeId}>
                                        <TableCell>
                                            <div className="flex items-center gap-3">
                                                <Avatar>
                                                    <AvatarImage src={member.avatar} />
                                                    <AvatarFallback>{member.employeeName.charAt(0)}</AvatarFallback>
                                                </Avatar>
                                                <span className="font-medium">{member.employeeName}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <Progress value={member.goalsProgress} className="w-32 h-2" />
                                                <span className="text-sm font-mono">{member.goalsProgress}%</span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant="outline" className={cn("border-none", getStatusBadgeClass(member.reviewStatus))}>
                                                {member.reviewStatus}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4"/></Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent>
                                                    <DropdownMenuItem onClick={() => handleStartReview(member)}>
                                                        {member.reviewStatus === 'Not Started' ? 'Start Review' : 'View/Edit Review'}
                                                    </DropdownMenuItem>
                                                     <DropdownMenuItem>View Goals</DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
        </>
    );
};

export default function PerformancePage() {
    const { user, effectiveRole } = useUser();
    const isManager = effectiveRole === 'Manager' || effectiveRole === 'Admin' || effectiveRole === 'Super Admin';

    if (!user) return <Skeleton className="h-screen w-full" />;

    return (
        <Tabs defaultValue="my-goals" className="w-full">
            <TabsList>
                <TabsTrigger value="my-goals">My Goals &amp; Reviews</TabsTrigger>
                {isManager && <TabsTrigger value="team-overview">Team Overview</TabsTrigger>}
            </TabsList>
            <TabsContent value="my-goals" className="pt-4">
                <MyGoalsTab userId={user.id} companyId={user.companyId} />
            </TabsContent>
            {isManager && (
                <TabsContent value="team-overview" className="pt-4">
                    <ManagerView managerId={user.id} />
                </TabsContent>
            )}
        </Tabs>
    );
}
