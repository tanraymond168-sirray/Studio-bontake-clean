
"use client";

import * as React from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { MoreHorizontal, PlusCircle, Upload, Edit, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { addDocumentSection, deleteDocumentSection, getDocumentSections, updateDocumentSection, addDocumentToSection, deleteDocumentFromSection, Document, DocumentSectionType } from "@/services/documents";
import { addAuditLog } from "@/services/audit";


const SectionDialog = ({ 
    section,
    onSave,
    children 
}: { 
    section: Omit<DocumentSectionType, 'id' | 'documents'> | DocumentSectionType | null;
    onSave: (data: Omit<DocumentSectionType, 'id' | 'documents'> | DocumentSectionType) => void; 
    children: React.ReactNode 
}) => {
    const [isOpen, setIsOpen] = React.useState(false);
    const [title, setTitle] = React.useState('');
    const [description, setDescription] = React.useState('');
    const [defaultAction, setDefaultAction] = React.useState<'Generate' | 'View'>('View');

    React.useEffect(() => {
        if (section && isOpen) {
            setTitle(section.title);
            setDescription(section.description);
            setDefaultAction(section.defaultAction);
        }
    }, [section, isOpen]);

    const handleSave = () => {
        if (title && description) {
            const data = { ...(section || {}), title, description, defaultAction } as Omit<DocumentSectionType, 'id' | 'documents'> | DocumentSectionType;
            onSave(data);
            setIsOpen(false);
            if (!section || !('id' in section)) {
                setTitle('');
                setDescription('');
                setDefaultAction('View');
            }
        }
    };

    const isEditing = section && 'id' in section;

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{isEditing ? 'Edit' : 'Add New'} Document Section</DialogTitle>
                    <DialogDescription>
                        {isEditing ? 'Update the details for this section.' : 'Create a new category to organize your HR documents.'}
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="section-title">Section Title</Label>
                        <Input id="section-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Performance Review Templates" />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="section-description">Description</Label>
                        <Textarea id="section-description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="A brief description of this section's purpose." />
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="section-action">Default Action for Documents</Label>
                        <Select onValueChange={(value) => setDefaultAction(value as 'Generate' | 'View')} value={defaultAction}>
                            <SelectTrigger id="section-action"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="View">View (for informational documents)</SelectItem>
                                <SelectItem value="Generate">Generate (for templates)</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => setIsOpen(false)}>Cancel</Button>
                    <Button onClick={handleSave}>{isEditing ? 'Save Changes' : 'Add Section'}</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

const DocumentSectionCard = ({ section, onEdit, onDelete, onAddDocument, onDeleteDocument }: { section: DocumentSectionType; onEdit: (section: DocumentSectionType) => void; onDelete: (id: string) => void; onAddDocument: (sectionId: string, documentName: string) => void; onDeleteDocument: (sectionId: string, documentId: string) => void; }) => {
    const { toast } = useToast();
    const fileInputRef = React.useRef<HTMLInputElement>(null);

    const handleAction = (action: string, docName?: string) => {
        let title = "Action Triggered";
        let description = `The "${action}" action was triggered.`;

        if (action === 'Generate') {
            title = "Document Generation";
            description = `A new document is being generated from "${docName}".`;
        } else if (action === 'Upload') {
            fileInputRef.current?.click();
            return;
        } else if (action === 'Download') {
            title = 'Download Started';
            description = `Downloading "${docName}"...`;
        } else if (action === 'View Details') {
            title = 'Viewing Details';
            description = `Displaying details for "${docName}".`;
        }

        toast({ title, description });
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            onAddDocument(section.id, file.name);
            toast({
                title: "File Uploaded",
                description: `${file.name} has been added to "${section.title}".`,
            });
             // Reset file input to allow uploading the same file again
            if (e.target) {
                e.target.value = "";
            }
        }
    };

    return (
        <Card>
            <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileChange} />
            <CardHeader>
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle>{section.title}</CardTitle>
                        <CardDescription>{section.description}</CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                         <SectionDialog section={section} onSave={(data) => onEdit(data as DocumentSectionType)}>
                            <Button variant="outline" size="sm"><Edit className="mr-2 h-4 w-4" /> Edit Section</Button>
                        </SectionDialog>
                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button variant="destructive" size="sm"><Trash2 className="mr-2 h-4 w-4" /> Delete Section</Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        This action cannot be undone. This will permanently delete the <strong>{section.title}</strong> section and all documents within it.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => onDelete(section.id)}>Confirm Delete</AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                        <Button size="sm" onClick={() => handleAction('Upload')}><Upload className="mr-2 h-4 w-4" /> Upload</Button>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <div className="rounded-md border">
                     <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Document Name</TableHead>
                                <TableHead>Last Modified</TableHead>
                                <TableHead>Owner</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {section.documents.map((doc) => (
                                 <TableRow key={doc.id}>
                                    <TableCell className="font-medium">{doc.name}</TableCell>
                                    <TableCell>{doc.lastModified}</TableCell>
                                    <TableCell><Badge variant="secondary">{doc.owner}</Badge></TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex items-center justify-end gap-2">
                                            <Button variant="outline" size="sm" onClick={() => handleAction(section.defaultAction, doc.name)}>{section.defaultAction}</Button>
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" className="h-8 w-8 p-0">
                                                        <span className="sr-only">Open menu</span>
                                                        <MoreHorizontal className="h-4 w-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <DropdownMenuItem onClick={() => handleAction('View Details', doc.name)}>View Details</DropdownMenuItem>
                                                    <DropdownMenuItem onClick={() => handleAction('Download', doc.name)}>Download</DropdownMenuItem>
                                                    <DropdownMenuItem className="text-destructive" onClick={() => onDeleteDocument(section.id, doc.id)}>Delete</DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            </CardContent>
        </Card>
    );
};

export default function DocumentsPage() {
    const { toast } = useToast();
    const [sections, setSections] = React.useState<DocumentSectionType[]>([]);
    
    const fetchSections = React.useCallback(async () => {
        const data = await getDocumentSections();
        setSections(data);
    }, []);
    
    React.useEffect(() => {
        fetchSections();
    }, [fetchSections]);

    const handleAddSection = async (newSectionData: Omit<DocumentSectionType, 'id' | 'documents'> | DocumentSectionType) => {
        const newSection = await addDocumentSection(newSectionData as any);
        await addAuditLog({
            user: "admin@example.com", action: "CREATE", entityType: "Document Section", entityId: newSection.id,
            details: `Created new document section: "${newSection.title}"`
        });
        await fetchSections();
        toast({
            title: 'Section Added',
            description: `The "${newSection.title}" section has been created.`
        })
    };
    
    const handleEditSection = async (updatedSection: DocumentSectionType) => {
        await updateDocumentSection(updatedSection);
        await addAuditLog({
            user: "admin@example.com", action: "UPDATE", entityType: "Document Section", entityId: updatedSection.id,
            details: `Updated document section: "${updatedSection.title}"`
        });
        await fetchSections();
        toast({
            title: 'Section Updated',
            description: `The "${updatedSection.title}" section has been updated.`
        });
    };

    const handleDeleteSection = async (id: string) => {
        const sectionToDelete = sections.find(s => s.id === id);
        await deleteDocumentSection(id);
        if (sectionToDelete) {
             await addAuditLog({
                user: "admin@example.com", action: "DELETE", entityType: "Document Section", entityId: id,
                details: `Deleted document section: "${sectionToDelete.title}"`
            });
        }
        await fetchSections();
        toast({
            title: 'Section Deleted',
            description: 'The document section has been deleted.',
            variant: 'destructive',
        });
    };
    
    const handleAddDocument = async (sectionId: string, documentName: string) => {
        const section = sections.find(s => s.id === sectionId);
        const newDoc = await addDocumentToSection(sectionId, documentName);
         if (section) {
            await addAuditLog({
                user: "admin@example.com", action: "CREATE", entityType: "Document", entityId: newDoc.id,
                details: `Added document "${documentName}" to section "${section.title}"`
            });
        }
        await fetchSections();
    };
    
    const handleDeleteDocument = async (sectionId: string, documentId: string) => {
        const section = sections.find(s => s.id === sectionId);
        const doc = section?.documents.find(d => d.id === documentId);
        await deleteDocumentFromSection(sectionId, documentId);
        if (section && doc) {
            await addAuditLog({
                user: "admin@example.com", action: "DELETE", entityType: "Document", entityId: documentId,
                details: `Deleted document "${doc.name}" from section "${section.title}"`
            });
        }
        await fetchSections();
         toast({
            title: 'Document Deleted',
            description: `"${doc?.name || 'Document'}" has been deleted.`,
            variant: 'destructive',
        });
    };

    return (
        <div className="space-y-6">
             <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">HR Document Center</h1>
                    <p className="text-muted-foreground">Manage standard forms, templates, and company-wide documents.</p>
                </div>
                <SectionDialog 
                    section={null} 
                    onSave={handleAddSection}
                >
                    <Button>
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Add Section
                    </Button>
                </SectionDialog>
            </div>
            
            <div className="space-y-6">
                {sections.map((section) => (
                    <DocumentSectionCard 
                        key={section.id} 
                        section={section} 
                        onEdit={handleEditSection}
                        onDelete={handleDeleteSection}
                        onAddDocument={handleAddDocument}
                        onDeleteDocument={handleDeleteDocument}
                    />
                ))}
            </div>
        </div>
    );
}
