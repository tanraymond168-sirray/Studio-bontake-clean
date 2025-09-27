
"use client";

import * as React from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Download } from "lucide-react";

// Mock data representing the org chart structure
const orgChartData = {
  name: "Diana Prince",
  title: "CEO",
  avatar: "https://i.pravatar.cc/150?u=diana",
  children: [
    {
      name: "Alice Wonderland",
      title: "Head of Engineering",
      avatar: "https://i.pravatar.cc/150?u=alice",
      children: [
        { name: "Bob Builder", title: "Software Engineer", avatar: "https://i.pravatar.cc/150?u=bob", children: [] },
        { name: "Charlie Chaplin", title: "QA Engineer", avatar: "https://i.pravatar.cc/150?u=charlie", children: [] },
      ],
    },
    {
      name: "Ethan Hunt",
      title: "Head of Product",
      avatar: "https://i.pravatar.cc/150?u=ethan",
      children: [
        { name: "Frank Sinatra", title: "Product Manager", avatar: "https://i.pravatar.cc/150?u=frank", children: [] },
      ],
    },
  ],
};

const OrgChartNode = ({ node }: { node: typeof orgChartData }) => (
  <div className="flex flex-col items-center">
    <div className="relative flex flex-col items-center p-4 rounded-lg border bg-card shadow-sm w-48">
      <Avatar>
        <AvatarImage src={node.avatar} />
        <AvatarFallback>{node.name.charAt(0)}</AvatarFallback>
      </Avatar>
      <p className="font-semibold mt-2">{node.name}</p>
      <p className="text-xs text-muted-foreground">{node.title}</p>
    </div>
    {node.children && node.children.length > 0 && (
      <>
        <div className="h-8 w-px bg-border" />
        <div className="flex justify-center gap-8">
          {node.children.map((child, index) => (
             <div key={index} className="relative flex flex-col items-center">
                {/* Connecting line to parent */}
                <div className="absolute top-0 h-8 w-px bg-border -z-10" />
                {/* Horizontal line */}
                {node.children.length > 1 && (
                     <div className={`absolute top-0 h-px bg-border ${index === 0 ? 'left-1/2 w-1/2' : index === node.children.length - 1 ? 'right-1/2 w-1/2' : 'w-full' }`}/>
                )}
                <OrgChartNode node={child} />
             </div>
          ))}
        </div>
      </>
    )}
  </div>
);


export default function OrgChartPage() {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
            <CardTitle>Organization Chart</CardTitle>
            <CardDescription>Visualize the reporting structure of your organization.</CardDescription>
        </div>
        <Button variant="outline">
            <Download className="mr-2 h-4 w-4"/>
            Download
        </Button>
      </CardHeader>
      <CardContent>
        <div className="mb-6 p-4 border rounded-lg bg-muted/50">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                 <Select>
                    <SelectTrigger><SelectValue placeholder="All Departments" /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="engineering">Engineering</SelectItem>
                        <SelectItem value="product">Product</SelectItem>
                        <SelectItem value="design">Design</SelectItem>
                        <SelectItem value="hr">Human Resources</SelectItem>
                        <SelectItem value="marketing">Marketing</SelectItem>
                    </SelectContent>
                </Select>
                 <Select>
                    <SelectTrigger><SelectValue placeholder="All Locations" /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="sf">San Francisco</SelectItem>
                        <SelectItem value="ny">New York</SelectItem>
                        <SelectItem value="remote">Remote</SelectItem>
                    </SelectContent>
                </Select>
                 <Select>
                    <SelectTrigger><SelectValue placeholder="All Statuses" /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="on-leave">On Leave</SelectItem>
                    </SelectContent>
                </Select>
                <Input placeholder="Filter by Employee Name..." />
            </div>
        </div>

        <div className="w-full overflow-x-auto p-4">
             <div className="flex justify-center">
                <OrgChartNode node={orgChartData} />
             </div>
        </div>

      </CardContent>
    </Card>
  );
}

    