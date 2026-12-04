"use client";
import styles from "./styles.module.css";
// React hooks
import { useEffect, useRef, useState } from 'react';
import type { Product } from './products';
import Link from "next/link";
import { authClient } from "./lib/auth-client";

type NewProductDetails = Omit<Product, "id" | "image"> & {image: File};

type EditProductDetails = Omit<Product, "image"> & {image: File | null};

type NewProductsProps = {
    onAddProduct: (details: NewProductDetails) => Promise<void>;
};

type CardProps = Product & {
    onRemoveProduct: (id: number) => void;
    onEditProduct: (id: number) => void;
};

type SwapindowProp = {
    state: boolean;
    onSwapWindow: () => void;
}

type DisplayDetailsProp = Product & {
    onDisplayDetails: () => void;
}

type ProductManagementProps = {
    products: Product[];
};

type NotificationProp = {
    message: string;
    positive: boolean;
}

type EditProductProps = {
    product: Product;
    onSave: (product: EditProductDetails) => Promise<void>;
    onCancel: () => void;
};

// function to add a new value to the database, it takes details which is basically a product omitting id, since the database
// is in charge of adding unique id (technically its just a counter that increments by one with each new product).
// and this function returns a Product objet unless an error happens
async function createProduct(details: NewProductDetails): Promise<Product>{
    const formData = new FormData();
    formData.append("name", details.name);
    formData.append("priceCents", String(details.priceCents));
    formData.append("description", details.description);
    formData.append("image", details.image);

    // HTTP request targeting POST function in /api/products
    const response = await fetch("/api/products", {
        method: "POST",
        // Passing a formData instead of JSON
        body: formData,
    });

    // If the response was not sucessful then I throw an error
    if(!response.ok){
        throw new Error("Couldn't save product");
    }

    // othwerise it was successful and I return the response
    return response.json();
}

// This function does exactly the opposite of createProduct, but instead of passing a Product without an id
// im only getting the id
async function deleteProduct(id: number): Promise<Pick<Product, "id" | "name">>{
    // Again a HTTP request to /api/products
    const response = await fetch("/api/products", {
        // targeting the delete function
        method: "DELETE",
        // again passing a JSON
        headers: {
            "Content-Type": "application/json",
        },
        // This is the JSON, its just the product id since I'm targeting this on /api/products
        body: JSON.stringify(id)
    });

    // if an issue was found then I create an Error object and throw it
    if(!response.ok){
        throw new Error("Couldn't remove product");
    }

    //otherwise no error and I return the product's id and name. Name is mostly for the toast notification
    return response.json();
}

async function editProduct(information: EditProductDetails): Promise<Product>{
    const formData = new FormData();
    formData.append("id", String(information.id));
    formData.append("name", information.name);
    formData.append("priceCents", String(information.priceCents));
    formData.append("description", information.description);
    if(information.image) formData.append("image", information.image);

    const response = await fetch("/api/products", {
        method: "PUT",
        // passing formData instead of JSON
        body: formData,
    })

    if(!response.ok){
        throw new Error("Couln't edit product");
    }
    return response.json();
}

async function uploadImage(file: File){
    const formData = new FormData();
    formData.append("image", file);

    const response = await fetch("/api/uploads", {
        method: "POST",
        body: formData,
    });

    if(!response.ok){
        throw new Error("Image failed to upload");
    }

    return response.json();
}

export function Card(prop: CardProps){
    const [counter, setCounter] = useState(0);
    const [display, setDisplay] = useState(false);
    //console.log("CSS Module:", styles);
    //console.log("cardBack:", styles.cardBack);

    function decrement(){
        if(counter > 0){
            setCounter(preCounter => preCounter - 1);
            console.log(`Decrement: ${counter}`);
        }
    }

    function increment(){
        setCounter(prevCounter => prevCounter + 1);
        console.log(`Increment: ${counter}`)
    }
    
    function modify(newVal: HTMLInputElement){
        if(Number(newVal.value) >= 0){
            setCounter(Number(newVal.value));
            console.log(`Change: ${counter}`);
        }
    }

    function swapDisplay(){
        setDisplay(prevDisplay => !prevDisplay);
    }

    const { data: session, isPending } = authClient.useSession();
    const isAdmin = !isPending && session?.user.role === "admin";

    return(
        <div className={styles.cardBack}>
            {isAdmin ? <div>
            <button type="button" className={styles.cardEditButton} onClick={() => prop.onEditProduct(prop.id)}>Edit</button>
            <button type="button" className={styles.cardRemoveButton} onClick={() => prop.onRemoveProduct(prop.id)} aria-label={`Remove ${prop.name}`}>X</button>
            </div> : <div></div>
            }
            <img className={styles.cardImage} src={prop.image}></img>
            <p className={styles.prodHeader}>{prop.name}</p>
            <p>${prop.priceCents / 100}</p>
            <div className={styles.cardButton}>
                <button onClick={decrement} className={styles.cardButtonsMinus}> - </button>
                <input value={counter} onChange={(event) => modify(event.currentTarget)} className={`${styles.cardInput}`} placeholder="0"></input>
                <button onClick={increment} className={styles.cardButtonsPlus}> + </button>
            </div>
            <button className={styles.cardSubmitButton}>Add to Cart</button>
            <button type="button" onClick={swapDisplay} className={styles.productWindowExpand}>View Details</button>
            {display && (<ProductDescription id={prop.id} name={prop.name} priceCents={prop.priceCents} description={prop.description} image={prop.image} onDisplayDetails={swapDisplay}/>)}
        </div>
    );
}

// Component that allows the addition of new products to the array of element and database
export function NewProductsArea({onAddProduct}: NewProductsProps){
    // useStates are react hooks that trigger a rerender when their setter function is used.
    // In this case Im using them as variables to hold the data of the new products
    const [name, setName] = useState("");
    const [price, setPrice] = useState("");
    const [description, setDescription] = useState("");
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [message, setMessage] = useState("");

    const [isSubmitting, setIsSubmitting] = useState(false);

    const imageInputRef = useRef<HTMLInputElement>(null);
    // A form is used to collect the product's information
    // once submitted the data is validated, checking if something is missing. If it is, then the user is informed
    // through a message displayed right below the inputs
    
    // Uploading the image is currently work in progress

    // but if no issues are found then it call onAddProduct to integrate this product to the database
    // and cleans the input areas for new products. Also, if a product is currently being uploaded the submit button gets disabled.
    return(
        <div className={styles.newProdInputsArea} >
            <form
            onSubmit={async (event) => {
                event.preventDefault();

                if(isSubmitting) return;
                setMessage("");
                setIsSubmitting(true);

                try{
                    if(!name.trim() || !price.trim() || !description.trim() || !imageFile ||
                    !Number.isFinite(Number(price)) || Number(price) < 0 ){
                        setMessage("Error uploading new product");
                        return;
                    }

                    await onAddProduct({
                        name:name.trim(),
                        priceCents: Math.round(Number(price) * 100),
                        description: description.trim(),
                        image: imageFile
                    });

                    // Clearing inputs for next products
                    setName("");
                    setPrice("");
                    setDescription("");
                    setMessage(`New Product: ${name} was Successfully added!`);

                    setImageFile(null);
                    if(imageInputRef.current){
                        imageInputRef.current.value = "";
                    }
        
                }
                catch(error){
                    console.log(error);
                    setMessage("failed to upload")
                }
                finally{
                    setIsSubmitting(false);
                }
            }}>
            <label className={styles.editLabel} htmlFor="new-product-name">Product name</label>
            <input id="new-product-name" value={name} className={styles.newProdInputs} type="text" placeholder="Greek yogurt" onChange={(event) => setName(event.currentTarget.value)} disabled={isSubmitting} required></input>
            
            <label className={styles.editLabel} htmlFor="new-product-price">Price ($)</label>
            <input id="new-product-price" min="0" step={0.01} value={price} className={styles.newProdInputs} type="number" placeholder="price" onChange={(event) => setPrice((event.currentTarget.value))} disabled={isSubmitting} required></input>
            
            <label className={styles.editLabel} htmlFor="new-product-description">Description</label>
            <textarea id="new-product-description" className={styles.newProdInputs} value={description} rows={5} placeholder="Describe this product" onChange={(event) => setDescription(event.currentTarget.value)} disabled={isSubmitting} required></textarea>

            <label className={styles.editLabel} htmlFor="new-product-image">Product Image</label>
            <input id="new-product-image" ref={imageInputRef} className={styles.newProdInputs} type="file" accept="image/*" onChange={(event) => setImageFile(event.currentTarget.files?.[0] ?? null)} disabled={isSubmitting} required></input>
            
            <button disabled={isSubmitting} className={`${styles.newProdButton}`} type="submit">{isSubmitting ? "Adding..." : "Add Product"}</button>
            </form>
            <p className={styles.addProdMessage}>{message}</p>
        </div>
    )
}

export function ProductManagement({ products: databaseProducts, }: ProductManagementProps){
    // Array with a list a list of products
    const [products, setProducts] = useState<Product[]>(databaseProducts);
    // determines whether to display addNewProduct or the list of Products
    const [check, setCheck] = useState(false);
    // Filters the products based on this state
    const [nameFilter, setNameFilter] = useState("");
    // Used to display the toast notifications
    const [notification, setNotification] = useState<(NotificationProp & { id: string }) | null>(null);
    const [editProd, setEditProd] = useState<Product | null>(null);
    
    // traverses array of types to create cards and filters them based on the nameFilter, so that the array doesnt change, but the values displayed do
    const displayProducts = products.filter((prod) => prod.name.includes(nameFilter)).map((prod) =>(
    <Card id={prod.id} key={prod.id} name={prod.name} priceCents={prod.priceCents} description={prod.description} image={prod.image} onRemoveProduct={removeProduct} onEditProduct={() => setEditProd(prod)}></Card>
    ));

    // function to add a new product
    async function addProduct(details: NewProductDetails){
        try{
            // Calls createProduct which then makes a HTTP request to add the product to the database
            const savedProduct = await createProduct(details);

            // Creates a Toast Notification letting the user know that the product was added to database
            setNotification({id: crypto.randomUUID(), message: `${savedProduct.name} was added`, positive:true});

            // spreads (destructs) prevProducts within squared brackets along with product to integrate it into the array
            setProducts((prevProducts) => [...prevProducts, savedProduct]);
        }
        catch(error){
            console.error(error);
            throw error;
        }
    }

    async function removeProduct(id: number){
        try{
            // returning the name and id, so that a sucess message can be displayed for some secs.
            const removedItem = await deleteProduct(id);

            setNotification({id: crypto.randomUUID(), message: `${removedItem.name} was removed`, positive: false});

            // using filter method of array keeps all elements that do not have the same id as the one passed to this function
            setProducts(prevProducts => prevProducts.filter((cur) => cur.id != id))
        }
        // in case an error is detected it will be displayed on the error console
        catch(error){
            console.error(error);
        }
    }

    async function saveProduct(product: EditProductDetails){
        const updatedProd = await editProduct(product);

        setProducts(prevProducts => prevProducts.map(prod => {
            if(prod.id !== updatedProd.id) return prod;
            return {
                ...updatedProd,
                image: product.image ? `${updatedProd.image}?v=${crypto.randomUUID()}` : prod.image
            };
        }
        ));

        setEditProd(null);

        setNotification({id: crypto.randomUUID(), message: `${updatedProd.name} was updated`, positive: true});
    }

    function swapWindow(){
        // toggles true/flase to decide whether to display the list of elements or the new Product compnent
        setCheck(prevCheck => !prevCheck);
    }

    function filterByName(input : HTMLInputElement){
        //sets State name which causes a rerender that filters out anything that does not contain the input
        setNameFilter(input.value);
    }

    // Function creates a sorted array based on price and replaces the current Product array with this copy
    function sortByPrice(){
        const copy: Product[] = [...products].sort((a,b) => a.priceCents - b.priceCents);
        setProducts((copy));
    }

    // Same as above, but using name rather than product price
    function sortByName(){
        const copy: Product[] = [...products].sort((a,b) => a.name.localeCompare(b.name));
        setProducts(copy);
    }

    const { data: session, isPending } = authClient.useSession();
    const isAdmin = !isPending && session?.user.role === "admin";

    return(
        <>
            <Header onSwapWindow={swapWindow} state={check}></Header>
            {notification && (<Notification key={notification.id} message={notification.message} positive={notification.positive} onDismiss={() => setNotification(null)}></Notification>)}
            {!check && editProd !== null && (<EditProduct key={editProd.id} product={editProd} onSave={saveProduct} onCancel={() => setEditProd(null)}></EditProduct>)}
            {check ? <div>
            {isAdmin && <h2 className={styles.prodSecHead}>Add New Products:</h2>}
            {isAdmin && <NewProductsArea onAddProduct={addProduct}/>}
            </div> 
            : 
            <div>
            <h2 className={styles.prodSecHead}>Products:</h2>
                <div className={styles.filteringSection}>
                    Sort by:
                    <button onClick={sortByName} className={`${styles.filterButton}`}>Name</button>
                    <button onClick={sortByPrice} className={`${styles.filterButton}`}>Price</button>
                    <br></br>
                    <label htmlFor="prod-search">Search by name:</label>
                    <input id="prod-search" value={nameFilter} type="text" placeholder="Yogurt" onChange={(event) => filterByName(event.currentTarget)}></input>
                </div>
                <div className={styles.productsDiv}>
                    {displayProducts}
                </div>
            </div>}
        </>
    );
}

/* Function takes a callback to onSwapWindow which toggles between true/false in ProductManagement 
    to decide whether to render NewProductsArea or the list of current Products on the database.
    And a boolean to decide whether to print a button with "List of Products" or "Add new product"
    */
export function Header(prop: SwapindowProp){
    const [accountOpen, setAccountOpen] = useState(false);
    const [isSigningOut, setIsSigningOut] = useState(false);
    const [accountError, setAccountError] = useState("");

    const accountRef = useRef<HTMLDivElement>(null);
    const accountButtonRef = useRef<HTMLButtonElement>(null);

    const {data: session, isPending} = authClient.useSession();
    const isAdmin = !isPending && session?.user.role === "admin";

    // displays either the first character of the user or ? on the profile button
    const initial = session?.user.name?.trim().charAt(0).toUpperCase() || "?";

    async function handleLogout(){
        if(isSigningOut) return;

        setIsSigningOut(true);
        setAccountError("");

        try{
            const {error} = await authClient.signOut();

            if(error){
                setAccountError("Couldnt log out. try again");
                return;
            }

            window.location.assign("/");
        }
        catch{
            setAccountError("Could not log out. Try again.");
        }
        finally{
            setIsSigningOut(false);
        }
    }

    useEffect(() => {
        // if the account dropdown is not open auto returns
        if(!accountOpen) return;

        //Otherwise is open detects if the escape key is pressed or the user clicks outside of the account drop area
        // if so closes it
        function handleOutsideClick(event: PointerEvent){
            if(event.target instanceof Node && !accountRef.current?.contains(event.target)){
                setAccountOpen(false);
            }
        }

        function handleEscape(event: KeyboardEvent){
            if(event.key === "Escape"){
                setAccountOpen(false);
                accountButtonRef.current?.focus();
            }
        }

        document.addEventListener("pointerdown", handleOutsideClick);
        document.addEventListener("keydown", handleEscape);

        return () => {
            document.removeEventListener("pointerdown", handleOutsideClick);
            document.removeEventListener("keydown", handleEscape);
        };
    }, [accountOpen]);

    return(
        <header className={styles.pageHeader}>
            <img alt="" className={styles.storeImage} src='/images/missing.avif'></img>
            <h1 className={styles.storeName}>Store Name</h1>
            <nav className={styles.pageHeaderNav}>
                {prop.state ? (
                <button onClick={prop.onSwapWindow} className={styles.navButtons}>List of Products</button>) : isAdmin ? (
                <button onClick={prop.onSwapWindow} className={styles.navButtons}>Add new Product</button>) : null}
                
                <div ref={accountRef} className={styles.accountArea} onBlur={(event) => {if(!event.currentTarget.contains(event.relatedTarget)){setAccountOpen(false);}}}>
                    <button type="button" ref={accountButtonRef} className={styles.accountButton} disabled={isPending} aria-label={isPending ? "Loading account" : session ? `Account for ${session.user.name}` : "Account"} aria-expanded={accountOpen} aria-controls="account-dropdown" onClick={() => setAccountOpen(open => !open)}>{isPending ? "..." : session ? initial : "?"}</button>
                    <div id="account-dropdown" className={styles.accountDropdown} hidden={!accountOpen}>
                        {isPending ? ( <p role="status">Loading account...</p>) 
                        : session ? 
                        (<>
                            <p className={styles.accountName}>{session.user.name}</p>
                            <Link href="/account" className={styles.accountAction} onClick={() => setAccountOpen(false)} >Account Settings</Link>
                            <button type="button" className={styles.accountAction} onClick={handleLogout} disabled={isSigningOut}>{isSigningOut ? "Logging out..." : "Log out"}</button>
                        </>) 
                        : (<Link className={styles.accountAction} href="/sign-up" onClick={() => setAccountOpen(false)}>Sign up / Log in</Link>)}
                        {accountError && (<p className={styles.accountError} role="alert">{accountError}</p>)}
                    </div>
                </div>
            </nav>
        </header>
    );
}

// Component takes a Product object and display's its information, it also contains a callback to close
// this same compoenent with the X button
function ProductDescription(product: DisplayDetailsProp){
    const dialogRef = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        const dialog = dialogRef.current;
        if(!dialog) return;

        dialog.showModal();

        return () => dialog.close();
    }, []);

    return(
        <dialog ref={dialogRef} className={styles.productWindow} aria-labelledby={`product-title-${product.id}`} 
        onCancel={(event) => {
            event.preventDefault();  
            product.onDisplayDetails();
        }}>
            <div className={styles.productWindowRelative}>
                <button type="button" className={styles.closeProductWindow} onClick={product.onDisplayDetails} aria-label="Close product details" autoFocus>X</button>
                <h2 id={`product-title-${product.id}`} className={styles.prodWindowTitle}>{product.name}</h2>
                <div className={styles.productDetailsLayout}>
                    <img className={styles.prodWindowImage} src={product.image} alt={product.name} />
                    <p className={styles.prodWindowDescription}>{product.description}</p>
                </div>
            </div>
        </dialog>
    );
}

// Component to display toast notification. takes in a prop with the product's name and a boolean to decide
// the color of the notification: red for negative/removing and blue for positive/adding
function Notification(prop: NotificationProp & {onDismiss: () => void}){
    return(
    <div className={styles.annouceMessage} onAnimationEnd={prop.onDismiss} role="status">
        {/*if the boleean is positive then style.positive will be used to display the message resulting in blue text
        otherwise style.negative will be used for red text*/}
        {prop.positive ? 
        <p className={styles.positive}>{prop.message}</p> : 
        <p className={styles.negative}>{prop.message}</p>
        }
    </div>);
}

function EditProduct({product, onSave, onCancel}: EditProductProps){
    const [name, setName] = useState(product.name);
    const [price, setPrice] = useState((product.priceCents / 100).toFixed(2));
    const [description, setDescription] = useState(product.description);
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [message, setMessage] = useState("");
    const [imagePreview, setImagePreview] = useState(product.image);

    const dialogRef = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        const dialog = dialogRef.current;
        if(!dialog) return;

        dialog.showModal();

        return () => dialog.close();
    }, []);

    useEffect(() => {
        if(!imageFile){
            setImagePreview(product.image);
            return;
        }
        
        const previewUrl = URL.createObjectURL(imageFile);
        setImagePreview(previewUrl);

        return () => {
            URL.revokeObjectURL(previewUrl);
        };
    }, [imageFile, product.image]);

    return(
            <dialog ref={dialogRef} className={styles.editWindow} aria-labelledby="edit-product-title" onCancel={(event) => {
                event.preventDefault();
                if(!isSubmitting){
                    onCancel();
                }
            }}>
                <button className={styles.editButtonExit} type="button" onClick={onCancel} aria-label="Close product editor" disabled={isSubmitting}>X</button>
                <h2 id="edit-product-title">Edit Product</h2>

                <form onSubmit={async (event) => {
                    event.preventDefault();

                    if(isSubmitting) return;

                    setMessage("");

                    if(!name.trim() || !description.trim()){
                        setMessage("Please enter a name and description");
                        return;
                    }

                    setIsSubmitting(true);

                    try{
                        await onSave({
                            ...product,
                            name: name.trim(),
                            priceCents: Math.round(Number(price) * 100),
                            description: description.trim(),
                            image: imageFile
                        });
                    }
                    catch(error){
                        console.error(error);
                        setMessage("Couldn't save changes. Please try again");
                    }
                    finally{
                        setIsSubmitting(false);
                    }
                }}>
                    <label className={styles.editLabel} htmlFor="edit-name">Name:</label>
                    <input className={styles.editInput} id="edit-name" onChange={(event) => setName(event.currentTarget.value)} value={name} type="text" disabled={isSubmitting} required></input>

                    <label className={styles.editLabel} htmlFor="edit-price">Price:</label>
                    <input className={styles.editInput} id="edit-price" onChange={(event) => setPrice(event.currentTarget.value)} value={price} type="number" min="0" step="0.01" disabled={isSubmitting} required></input>
                    
                    <label className={styles.editLabel} htmlFor="edit-description">Description:</label>
                    <textarea className={styles.editInputDes} id="edit-description" onChange={(event) => setDescription(event.currentTarget.value)} value={description} rows={5} disabled={isSubmitting} required></textarea>
                    
                    <div className={styles.editImageSection}>
                        <img className={styles.editImage} src={imagePreview} alt={`Preview of ${name || product.image}`} />

                        <div className={styles.editImageControls}>
                            <label className={styles.editLabel} htmlFor="edit-image">Product Image</label>
                            <input className={styles.editImageInput} id="edit-image" type="file" accept="image/*" onChange={(event) => setImageFile(event.currentTarget.files?.[0] ?? null)} disabled={isSubmitting} aria-describedby="edit-image-help"></input>
                            <p id="edit-image-help" className={styles.editImageDescription}>Choose a replacement or keep current image</p>
                        </div>
                    </div>
                
                <button className={styles.editButton} type="submit" disabled={isSubmitting}>{isSubmitting ? "Saving..." : "Save Changes"}</button>
                {message && <p role="alert">{message}</p>}
                </form>
        </dialog>
    );
}